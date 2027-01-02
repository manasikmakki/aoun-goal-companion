import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { aiOutputSchema, outputJsonSchema, type PersonalizedPlan } from "./ai-schema";
import { z } from "zod";
type AIResult =
  | { ok: true; reply: string; plan: PersonalizedPlan | null; requestId: string | null }
  | { ok: false; code: string };
const geminiResponseSchema = z
  .object({
    promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
    candidates: z
      .array(
        z.object({
          finishReason: z.string().optional(),
          content: z
            .object({
              parts: z.array(z.object({ text: z.string().optional() })).optional(),
            })
            .optional(),
        }),
      )
      .optional(),
  })
  .passthrough();
const geminiEndpoint =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
function instructions(lang: "en" | "ar") {
  return `You are AOUN AI, a thoughtful everyday planning partner. Respond in ${lang === "ar" ? "Arabic" : "English"}. Use the entire conversation to personalize your answer. Give direct, helpful concise replies. If the user describes an actionable goal, return a realistic personalized plan with 3-8 concrete steps. Ask for clarification if essential details are missing. For normal questions, greetings, refusals, or unsafe requests, set plan to null. Always provide both an English title/steps and accurate Arabic translations for a plan, matching step order and count. Do not invent facts, prices, bookings, access to services or completed actions. You can only advise and produce plans; tasks are saved only when the user clicks Save. You have no web browsing or autonomous execution. For medical, financial and legal topics offer general guidance, not professional advice. Output valid JSON that matches the supplied schema.`;
}
type AounInput = {
  lang: "en" | "ar";
  messages: { role: "user" | "assistant"; text: string }[];
};
export async function generateAounReply(data: AounInput): Promise<AIResult> {
  const provider = process.env["AOUN_AI_PROVIDER"]?.trim().toLowerCase() || "gemini";
  if (provider === "gemini") return generateGeminiReply(data);
  if (provider === "lovable") return generateLovableReply(data);
  console.error("AOUN AI provider is not supported.");
  return { ok: false, code: "configuration_error" };
}
async function generateGeminiReply(data: AounInput): Promise<AIResult> {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (!apiKey) {
    console.error("AOUN AI is not configured: GEMINI_API_KEY is missing.");
    return { ok: false, code: "configuration_error" };
  }
  try {
    const response = await fetch(geminiEndpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions(data.lang) }] },
        contents: data.messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.text }],
        })),
        generationConfig: { responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      console.error("AOUN Gemini request failed", { status: response.status });
      if (response.status === 400 || response.status === 401)
        return { ok: false, code: "authentication_error" };
      if (response.status === 403) return { ok: false, code: "permission_denied" };
      if (response.status === 429) return { ok: false, code: "rate_limited" };
      return { ok: false, code: "unknown" };
    }
    const result = geminiResponseSchema.safeParse(await response.json());
    if (!result.success) {
      console.error("AOUN Gemini response validation failed.");
      return { ok: false, code: "unknown" };
    }
    if (result.data.promptFeedback?.blockReason) return { ok: false, code: "content_filter" };
    const candidate = result.data.candidates?.[0];
    if (!candidate) return { ok: false, code: "unknown" };
    if (["SAFETY", "BLOCKLIST", "PROHIBITED_CONTENT"].includes(candidate.finishReason ?? ""))
      return { ok: false, code: "content_filter" };
    if (candidate.finishReason && candidate.finishReason !== "STOP")
      return { ok: false, code: "unknown" };
    const output = candidate.content?.parts
      ?.flatMap((part) => (part.text ? [part.text] : []))
      .join("");
    if (!output) return { ok: false, code: "unknown" };
    let parsedOutput: unknown;
    try {
      parsedOutput = JSON.parse(output);
    } catch {
      console.error("AOUN Gemini returned invalid JSON.");
      return { ok: false, code: "unknown" };
    }
    const parsed = aiOutputSchema.safeParse(parsedOutput);
    if (!parsed.success) {
      console.error("AOUN Gemini response did not match the response schema.");
      return { ok: false, code: "unknown" };
    }
    return {
      ok: true,
      ...parsed.data,
      requestId: response.headers.get("x-request-id") ?? response.headers.get("x-goog-request-id"),
    };
  } catch (error) {
    console.error("AOUN Gemini request failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return { ok: false, code: "unknown" };
  }
}
async function generateLovableReply(data: AounInput): Promise<AIResult> {
  if (!process.env["LOVABLE_API_KEY"]?.trim()) {
    console.error("AOUN AI is not configured: LOVABLE_API_KEY is missing.");
    return { ok: false, code: "configuration_error" };
  }

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      instructions: instructions(data.lang),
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
