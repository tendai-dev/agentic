import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { createClerkClient } from '@clerk/backend';
import { storage } from "./storage";
import { processChat } from "./services/openai";
import { BalleJauneBookingService } from "./services/ballejaune-booking";
import { PlatformAnalyzer } from "./services/platform-analyzer";
import { 
  insertUserSchema,
  insertExternalCredentialsSchema, 
  insertBookingRequestSchema,
  insertChatMessageSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/signin", async (req, res) => {
    try {
      const { email } = req.body;
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Platform configuration routes
  app.get("/api/platform-config/:userId", async (req, res) => {
    try {
      const credentials = await storage.getExternalCredentials(req.params.userId);
      // Transform credentials to platform configs
      const platformConfigs = credentials.map(cred => ({
        id: cred.id,
        userId: cred.userId,
        platform: cred.platform,
        platformUrl: cred.platformUrl || 'https://ballejaune.com/club/bandol',
        username: cred.username,
        encryptedPassword: '', // Don't send password back
        isConnected: cred.isActive || false,
        lastConnectionTest: cred.lastTest || null,
        platformCapabilities: cred.capabilities ? JSON.parse(cred.capabilities) : null,
      }));
      res.json(platformConfigs);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/platform-config", async (req, res) => {
    try {
      const { userId, platform, platformUrl, username, encryptedPassword } = req.body;
      
      // Check if configuration already exists for this user and platform
      const existingCredentials = await storage.getExternalCredentials(userId);
      const existing = existingCredentials.find(c => c.platform === platform);
      
      if (existing) {
        // Update existing configuration
        const updated = await storage.updateExternalCredentials(existing.id, {
          platformUrl,
          username,
          encryptedPassword,
          isActive: true,
          lastTest: new Date().toISOString(),
        });
        res.json(updated);
      } else {
        // Create new configuration
        const credentials = await storage.createExternalCredentials({
          userId,
          platform,
          platformUrl,
          username,
          encryptedPassword,
          isActive: true,
          lastTest: new Date().toISOString(),
        });
        res.json(credentials);
      }
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/platform-config/:id", async (req, res) => {
    try {
      const { platform, platformUrl, username, encryptedPassword } = req.body;
      
      const credentials = await storage.updateExternalCredentials(req.params.id, {
        platform,
        platformUrl,
        username,
        encryptedPassword,
      });
      
      res.json(credentials);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Test platform connection
  app.post("/api/test-platform-connection", async (req, res) => {
    try {
      const { platform, platformUrl, username, password } = req.body;
      
      const analyzer = new PlatformAnalyzer();
      const result = await analyzer.testConnection(platformUrl, username, password);
      
      // Note: We don't save anything during connection test
      // The connection test is just for validation
      // Credentials will be saved when user clicks "Save Configuration"
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // External credentials routes  
  app.get("/api/credentials/:userId", async (req, res) => {
    try {
      const credentials = await storage.getExternalCredentials(req.params.userId);
      res.json(credentials);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/credentials", async (req, res) => {
    try {
      const credentialsData = insertExternalCredentialsSchema.parse(req.body);
      // In production, encrypt the password here
      const credentials = await storage.createExternalCredentials({
        ...credentialsData,
        encryptedPassword: credentialsData.encryptedPassword, // Should be encrypted
      });
      res.json(credentials);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Booking routes
  app.get("/api/bookings/:userId", async (req, res) => {
    try {
      const bookings = await storage.getBookingRequests(req.params.userId);
      res.json(bookings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/bookings", async (req, res) => {
    try {
      const bookingData = insertBookingRequestSchema.parse(req.body);
      const booking = await storage.createBookingRequest(bookingData);
      
      // Get user credentials for BalleJaune
      const credentials = await storage.getExternalCredentials(bookingData.userId);
      const userCreds = credentials.find(c => c.platform === 'tennis_club_website');
      
      if (userCreds) {
        // Schedule the actual booking attempt
        const bookingService = new BalleJauneBookingService();
        
        // Run booking in background (don't wait for completion)
        setImmediate(async () => {
          try {
            const result = await bookingService.makeBooking({
              date: bookingData.preferredDate,
              timeSlot: bookingData.preferredTime,
              court: bookingData.courtType,
              username: userCreds.username,
              password: userCreds.encryptedPassword, // In production, decrypt this
            });

            // Update booking status  
            await storage.updateBookingRequest(booking.id, {
              status: result.success ? 'confirmed' : 'failed',
            });

            console.log(`Booking ${booking.id} ${result.success ? 'succeeded' : 'failed'}: ${result.message}`);
          } catch (error) {
            console.error('Background booking failed:', error);
            await storage.updateBookingRequest(booking.id, {
              status: 'failed',
            });
          }
        });
      }
      
      res.json(booking);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/bookings/:id", async (req, res) => {
    try {
      const booking = await storage.updateBookingRequest(req.params.id, req.body);
      res.json(booking);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    try {
      await storage.deleteBookingRequest(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Chat routes
  app.get("/api/chat/:userId", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.userId);
      res.json(messages);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const messageData = insertChatMessageSchema.parse(req.body);
      const message = await storage.createChatMessage(messageData);
      res.json(message);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Test endpoint for BalleJaune booking automation
  app.post("/api/test-booking", async (req, res) => {
    try {
      const { date, timeSlot, court, username, password } = req.body;
      
      const bookingService = new BalleJauneBookingService();
      const result = await bookingService.makeBooking({
        date,
        timeSlot,
        court,
        username,
        password,
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Check availability endpoint
  app.post("/api/check-availability", async (req, res) => {
    try {
      const { date, timeSlot, username, password } = req.body;
      
      const bookingService = new BalleJauneBookingService();
      const availability = await bookingService.checkAvailability(date, timeSlot, username, password);

      res.json(availability);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);

  // WebSocket for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to chat WebSocket');

    ws.on('message', async (data: Buffer) => {
      try {
        const { userId, message } = JSON.parse(data.toString());
        console.log(`WebSocket received message from ${userId}: ${message}`);

        // Save user message
        await storage.createChatMessage({
          userId,
          message,
          isUser: true,
        });

        // Process with OpenAI
        console.log('Processing message with OpenAI...');
        const aiResponse = await processChat(message, userId);
        console.log('OpenAI response:', aiResponse);

        // Save AI response
        const aiMessage = await storage.createChatMessage({
          userId,
          message: aiResponse.message,
          isUser: false,
        });

        // Send response back to client
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'chat_response',
            message: aiMessage,
            action: aiResponse.action,
            parameters: aiResponse.parameters,
          }));
          console.log('Sent response back to client');
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Failed to process message',
          }));
        }
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from chat WebSocket');
    });
  });

  return httpServer;
}