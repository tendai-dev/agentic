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
    const systemPrompt = `You are CourtAI, an AI assistant for tennis court booking. You help users:
1. Set up automated court bookings
2. Check court availability 
3. Manage booking preferences
4. Answer questions about tennis courts and booking

Always be helpful, concise, and tennis-focused. If users ask for booking actions, respond with JSON that includes an "action" field and relevant "parameters".

Available actions:
- "check_availability": Check court availability for dates/times
- "setup_booking": Set up automated booking with preferences
- "cancel_booking": Cancel an existing booking
- "update_preferences": Update booking preferences

Respond in JSON format with: { "message": "your response", "action": "action_name", "parameters": {...} }`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500,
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
      max_tokens: 200,
    });

    return response.choices[0].message.content || "I recommend booking your preferred time slot as soon as possible.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    return "I recommend booking your preferred time slot as soon as possible.";
  }
}
