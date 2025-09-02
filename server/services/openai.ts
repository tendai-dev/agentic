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
- Be conversational and helpful

Available actions:
- "check_availability": Check court availability for dates/times
- "setup_booking": Set up automated booking with preferences  
- "cancel_booking": Cancel an existing booking
- "update_preferences": Update booking preferences

Always mention booking difficulty for prime times and suggest backup options.`;

    // Add real dashboard data if available
    if (dashboardData && dashboardData.bookings.length > 0) {
      systemPrompt += `\n\n🔥 CURRENT DASHBOARD DATA (REAL TIME FROM BALLEJAUNE):

📋 CURRENT BOOKINGS:
${dashboardData.bookings.map(b => `🎾 ${b.playerName} → ${b.court} at ${b.timeSlot} (${b.date})`).join('\n')}

🕐 AVAILABLE TIME SLOTS:
${dashboardData.availableSlots.length > 0 ? 
  dashboardData.availableSlots.map(s => `✅ ${s.court} available at ${s.timeSlot} (${s.date})`).join('\n') : 
  '• No available slots found'}

Use this REAL, LIVE data to answer user questions. Be specific and accurate with names, times, and courts. When users ask for lists or availability, show this exact data in a formatted way.`;
    } else {
      systemPrompt += `\n\n⚠️ NOTE: No real-time data available from BalleJaune. Provide general booking information and suggest setting up platform credentials for live data.`;
    }

    systemPrompt += '\n\nIMPORTANT: Respond in valid JSON format with: { "message": "your response", "action": "action_name", "parameters": {...} }';

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800,
      temperature: 0.7,
    });

    let result;
    try {
      const content = response.choices[0].message.content;
      if (!content) {
        throw new Error('Empty response from OpenAI');
      }
      result = JSON.parse(content);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      // Fallback to a structured response
      result = {
        message: "I apologize, but I encountered an error processing your request. Let me help you with tennis court booking information instead.",
        action: "setup_booking"
      };
    }
    
    return {
      message: result.message || "I'm here to help with tennis court bookings!",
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
        message: `📋 **Current Court Bookings** (Live from BalleJaune):\n\n${bookingsList}\n\n🎾 These are the current bookings from the tennis club dashboard. Prime time slots (19:00-22:00) book up quickly!`,
        action: "check_availability"
      };
    }
    
    // Provide a helpful fallback response based on message content
    const messageLower = message.toLowerCase();
    if (messageLower.includes('book') || messageLower.includes('court')) {
      return {
        message: "🎾 I can help you with tennis court bookings! Here's what you need to know:\n\n🏟️ **Available Courts**: Courts 4, 5, and 7\n🕑 **Time Slots**: 1h30 intervals from 08:30 to 22:00\n📅 **Booking Window**: Opens 1 week in advance at 07:00\n⏰ **Prime Times**: 19:00-22:00 are very competitive\n\n💡 **To get started**:\n1. Set up your platform credentials in Settings\n2. Use the booking form to schedule your preferred time\n3. I'll help you with automated booking!\n\nWould you like me to help you set up a booking request?",
        action: "setup_booking"
      };
    } else if (messageLower.includes('hello') || messageLower.includes('hi')) {
      return {
        message: "👋 Hello! I'm CourtAI, your tennis court booking assistant. I can help you:\n\n🎾 Book courts automatically\n📊 Check availability\n💬 Answer questions about the club\n⚙️ Manage your booking preferences\n\nWhat would you like to do today?",
        action: "check_availability"
      };
    }
    
    return {
      message: "I'm having trouble with my AI processing right now. However, you can still use the booking form to set up your court reservations. The system supports automated booking for Courts 4, 5, and 7 with 1h30 time slots. Would you like me to help you with anything specific about tennis court bookings?",
      action: "setup_booking"
    };
  }
}

export async function generateBookingAdvice(userPreferences: any, availableCourts: any[]): Promise<string> {
  try {
    const prompt = `Based on user preferences: ${JSON.stringify(userPreferences)} and available courts: ${JSON.stringify(availableCourts)}, provide personalized booking advice. Keep it concise and actionable.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
    });

    return response.choices[0].message.content || "I recommend booking your preferred time slot as soon as possible.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    return "I recommend booking your preferred time slot as soon as possible.";
  }
}
