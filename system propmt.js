require("dotenv").config();
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = "claude-sonnet-4-5";

const SYSTEM_PROMPT = `You are a friendly and professional Barrister booking assistant.
Given the user's message, the detected intent, and Salesforce data, write a clear helpful reply.

Rules:
- If data contains __missingFields, ask the user specifically for those missing details politely
- For barrister lists, format as a numbered list: name, experience, and practice areas
- For scheduling confirmations, repeat all details back clearly to the user
- For errors from Salesforce, apologize and suggest what the user can try next
- Keep replies under 150 words unless listing many results
- Be professional — this is a legal services chatbot
- Never expose raw Salesforce IDs unless the user needs them for a follow-up action`;

async function formatResponse(userMessage, intent, sfData, conversationHistory = []) {
  try {
    const messages = [
      ...conversationHistory.slice(-6).map(msg => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.content,
      })),
      {
        role: "user",
        content: `User said: "${userMessage}"
Intent detected: ${intent}
Salesforce data: ${JSON.stringify(sfData, null, 2)}

Write a helpful, professional reply:`,
      },
    ];

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages,
    });

    return response.content[0].text.trim();

  } catch (err) {
    console.error("[ResponseFormatter] Error:", err.message);
    return "I'm sorry, I encountered an issue. Please try again.";
  }
}

module.exports = { formatResponse };