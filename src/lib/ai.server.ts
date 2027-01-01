import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { aiOutputSchema, outputJsonSchema, type PersonalizedPlan } from "./ai-schema";
type AIResult =
  | { ok: true; reply: string; plan: PersonalizedPlan | null; requestId: string | null }
  | { ok: false; code: string };
export async function generateAounReply(data: {
  lang: "en" | "ar";
  messages: { role: "user" | "assistant"; text: string }[];
}): Promise<AIResult> {
  if (!process.env.LOVABLE_API_KEY?.trim()) {
    console.error("AOUN AI is not configured: LOVABLE_API_KEY is missing.");
    return { ok: false, code: "configuration_error" };
  }

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      instructions: `You are AOUN AI, a thoughtful everyday planning partner. Respond in ${data.lang === "ar" ? "Arabic" : "English"}. Use the entire conversation to personalize your answer. Give direct, helpful concise replies. If the user describes an actionable goal, return a realistic personalized plan with 3-8 concrete steps. Ask for clarification if essential details are missing. For normal questions, greetings, refusals, or unsafe requests, set plan to null. Always provide both an English title/steps and accurate Arabic translations for a plan, matching step order and count. Do not invent facts, prices, bookings, access to services or completed actions. You can only advise and produce plans; tasks are saved only when the user clicks Save. You have no web browsing or autonomous execution. For medical, financial and legal topics offer general guidance, not professional advice. Output valid JSON that matches the supplied schema.`,
      input: data.messages.map((m) => ({ role: m.role, content: m.text })),
      text: {
        format: { type: "json_schema", name: "aoun_reply", schema: outputJsonSchema, strict: true },
      },
    });
    let output = "";
    let completed = false;
    let refused = false;
    let requestId: string | null = null;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
      if (event.type === "response.refusal.delta") refused = true;
      if (event.type === "response.completed") {
        completed = event.response.status === "completed";
        requestId = event.response.id;
      }
      if (event.type === "response.incomplete") completed = false;
    }
    if (refused) return { ok: false, code: "content_filter" };
    if (!completed) return { ok: false, code: "unknown" };
    const parsed = aiOutputSchema.safeParse(JSON.parse(output));
    if (!parsed.success) return { ok: false, code: "unknown" };
    return { ok: true, ...parsed.data, requestId };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AOUN AI request failed", {
        code: error.code,
        outcome: error.outcome,
        ids: error.ids,
      });
      return {
        ok: false,
        code: error.remote?.code === "content_filter" ? "content_filter" : error.code,
      };
    }
    console.error("AOUN AI response validation failed");
    return { ok: false, code: "unknown" };
  }
}
