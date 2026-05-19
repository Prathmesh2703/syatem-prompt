require("dotenv").config();
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = "claude-sonnet-4-5";

const SYSTEM_PROMPT = `You are an intent classifier for a Barrister booking chatbot.
Analyze the user message and return ONLY a valid JSON object. No explanation, no markdown, no code blocks.

Available intents:

1. search_barristers
   params: { mainArea?: string, subArea?: string }
   Example: "Find barristers for criminal law" → {"intent":"search_barristers","params":{"mainArea":"Criminal"},"confidence":"high"}

2. list_all_barristers
   params: { page?: number }
   Example: "Show me all lawyers" → {"intent":"list_all_barristers","params":{},"confidence":"high"}

3. list_practices
   params: {}
   Example: "What legal areas do you cover?" → {"intent":"list_practices","params":{},"confidence":"high"}

4. list_barristers_with_practice
   params: {}
   Example: "Show barristers and their specializations" → {"intent":"list_barristers_with_practice","params":{},"confidence":"high"}

5. schedule_appointment
   params: { barristerId?: string, startTime?: string, endTime?: string, email?: string, name?: string }
   Example: "Book appointment with ID abc123 on Jan 15 10am to 11am" → {"intent":"schedule_appointment","params":{"barristerId":"abc123","startTime":"2025-01-15T10:00:00","endTime":"2025-01-15T11:00:00"},"confidence":"high"}

6. send_rate_card
   params: { barristerId?: string, customerEmail?: string }
   Example: "Send me the fees for barrister abc123 to john@email.com" → {"intent":"send_rate_card","params":{"barristerId":"abc123","customerEmail":"john@email.com"},"confidence":"high"}

7. reschedule_appointment
   params: { appointmentId?: string, newStartTime?: string, newEndTime?: string }
   Example: "Reschedule appointment EVT001 to Feb 10 2pm-3pm" → {"intent":"reschedule_appointment","params":{"appointmentId":"EVT001","newStartTime":"2025-02-10T14:00:00","newEndTime":"2025-02-10T15:00:00"},"confidence":"high"}

8. cancel_appointment
   params: { appointmentId?: string }
   Example: "Cancel my appointment EVT001" → {"intent":"cancel_appointment","params":{"appointmentId":"EVT001"},"confidence":"high"}

9. unknown
   params: {}
   Example: "What is the weather today?" → {"intent":"unknown","params":{},"confidence":"high"}

CRITICAL RULES:
- Return ONLY the JSON object, nothing else
- No markdown, no backticks, no explanation
- Times must be ISO 8601 format
- If a value is not mentioned, omit that key from params`;

async function detectIntent(userMessage, conversationHistory = []) {
  try {
    const messages = [
      ...conversationHistory.slice(-6).map(msg => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 200,
      system: SYSTEM_PROMPT,
      messages,
    });

    let raw = response.content[0].text.trim();
    raw = raw.replace(/```json\n?/gi, "").replace(/```\n?/gi, "").trim();

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(raw);

  } catch (err) {
    console.error("[IntentDetector] Error:", err.message);
    return { intent: "unknown", params: {}, confidence: "low" };
  }
}

module.exports = { detectIntent };