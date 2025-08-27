import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export interface ChatResponse {
  message: string;
  action?: string;
  parameters?: Record<string, any>;
}

export async function processChat(message: string, userId: string, dashboardData?: {
  bookings: Array<{
    playerName: string;
    court: string;
    timeSlot: string;
    date: string;
  }>;
  availableSlots: Array<{
    court: string;
    timeSlot: string;
    date: string;
  }>;
}): Promise<ChatResponse> {
  try {
    let systemPrompt = `You are CourtAI, an AI assistant for tennis court booking at Tennis Club Bandol. You help users with automated bookings.

CLUB-SPECIFIC RULES YOU MUST FOLLOW:
🕑 Time Slots: 1h30 intervals from 08:30 to 22:00 (08:30-10:00, 10:00-11:30, etc.)
🏟️ Available Courts: Only Courts 4, 5, and 7 are bookable (Courts 1-3 for courses, Court 6 for externals)
📅 Booking Window: Courts open 1 week in advance at exactly 07:00
⏰ High Demand Times: 19:00-20:30 and 20:30-22:00 are VERY competitive, 17:30-19:00 is also difficult
🎯 Competition: Only 3 courts available makes booking extremely competitive

RESPONSE FORMATTING:
- When showing bookings/availability, use clear formatting with headers
- Always include specific player names and times when available
- Provide actionable next steps
- Use emojis for better readability (🎾, ⏰, 🏟️, ✅, ❌)
- Format data in readable lists or tables

Available actions:
- "check_availability": Check court availability for dates/times
- "setup_booking": Set up automated booking with preferences  
- "cancel_booking": Cancel an existing booking
- "update_preferences": Update booking preferences

Always mention booking difficulty for prime times and suggest backup options.`;

    // Add real dashboard data if available
    if (dashboardData) {
      systemPrompt += `\n\n🔥 CURRENT DASHBOARD DATA (REAL TIME FROM BALLEJAUNE):

📋 CURRENT BOOKINGS:
${dashboardData.bookings.length > 0 ? 
  dashboardData.bookings.map(b => `🎾 ${b.playerName} → ${b.court} at ${b.timeSlot} (${b.date})`).join('\n') : 
  '• No current bookings found'}

🕐 AVAILABLE TIME SLOTS:
${dashboardData.availableSlots.length > 0 ? 
  dashboardData.availableSlots.map(s => `✅ ${s.court} available at ${s.timeSlot} (${s.date})`).join('\n') : 
  '• No available slots found'}

Use this REAL, LIVE data to answer user questions. Be specific and accurate with names, times, and courts. When users ask for lists or availability, show this exact data in a formatted way.`;
    }

    systemPrompt += '\n\nRespond in JSON format with: { "message": "your response", "action": "action_name", "parameters": {...} }';

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // Fallback to stable model
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"message": "I apologize, but I encountered an error processing your request."}');
    
    return {
      message: result.message,
      action: result.action,
      parameters: result.parameters,
    };
  } catch (error) {
    console.error("OpenAI API error:", error);
    
    // If we have dashboard data, show it directly without AI processing
    if (dashboardData && dashboardData.bookings.length > 0) {
      const bookingsList = dashboardData.bookings
        .map(b => `🎾 **${b.playerName.replace(/\n/g, ' ').trim()}** → ${b.court} at ${b.timeSlot} (${b.date})`)
        .join('\n');
      
      return {
        message: `📋 **Today's Court Bookings** (Live from BalleJaune):\n\n${bookingsList}\n\n🎾 These are the current bookings from the tennis club dashboard. Prime time slots (19:00-22:00) book up quickly!`,
      };
    }
    
    // Provide a helpful fallback response
    if (message.toLowerCase().includes('book') || message.toLowerCase().includes('court')) {
      return {
        message: "I can help you with tennis court bookings! The available courts are 4, 5, and 7, with 1h30 time slots from 08:30 to 22:00. Courts open for booking 1 week in advance at 07:00. What would you like to book?",
        action: "setup_booking"
      };
    }
    
    return {
      message: "I'm having trouble with my AI processing right now. However, you can still use the booking form on the left to set up your court reservations. The system supports automated booking for Courts 4, 5, and 7 with 1h30 time slots.",
    };
  }
}

export async function generateBookingAdvice(userPreferences: any, availableCourts: any[]): Promise<string> {
  try {
    const prompt = `Based on user preferences: ${JSON.stringify(userPreferences)} and available courts: ${JSON.stringify(availableCourts)}, provide personalized booking advice. Keep it concise and actionable.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // Fallback to stable model
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
    });

    return response.choices[0].message.content || "I recommend booking your preferred time slot as soon as possible.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    return "I recommend booking your preferred time slot as soon as possible.";
  }
}
