import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR 
});

export interface ChatResponse {
  message: string;
  action?: string;
  parameters?: Record<string, any>;
}

export async function processChat(message: string, userId: string): Promise<ChatResponse> {
  try {
    const systemPrompt = `You are CourtAI, an AI assistant for tennis court booking at a specific tennis club. You help users with automated bookings.

CLUB-SPECIFIC RULES YOU MUST FOLLOW:
🕑 Time Slots: 1h30 intervals from 08:30 to 22:00 (08:30-10:00, 10:00-11:30, etc.)
🏟️ Available Courts: Only Courts 4, 5, and 7 are bookable (Courts 1-3 for courses, Court 6 for externals)
📅 Booking Window: Courts open 1 week in advance at exactly 07:00
⏰ High Demand Times: 19:00-20:30 and 20:30-22:00 are VERY competitive, 17:30-19:00 is also difficult
🎯 Competition: Only 3 courts available makes booking extremely competitive

When users request times like "19:00 on Friday", translate to "19:00-20:30" slot and warn about high competition.

Available actions:
- "check_availability": Check court availability for dates/times
- "setup_booking": Set up automated booking with preferences  
- "cancel_booking": Cancel an existing booking
- "update_preferences": Update booking preferences

Always mention booking difficulty for prime times and suggest backup options.

Respond in JSON format with: { "message": "your response", "action": "action_name", "parameters": {...} }`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"message": "I apologize, but I encountered an error processing your request."}');
    
    return {
      message: result.message,
      action: result.action,
      parameters: result.parameters,
    };
  } catch (error) {
    console.error("OpenAI API error:", error);
    return {
      message: "I'm experiencing technical difficulties right now. Please try again in a moment.",
    };
  }
}

export async function generateBookingAdvice(userPreferences: any, availableCourts: any[]): Promise<string> {
  try {
    const prompt = `Based on user preferences: ${JSON.stringify(userPreferences)} and available courts: ${JSON.stringify(availableCourts)}, provide personalized booking advice. Keep it concise and actionable.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 200,
    });

    return response.choices[0].message.content || "I recommend booking your preferred time slot as soon as possible.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    return "I recommend booking your preferred time slot as soon as possible.";
  }
}
