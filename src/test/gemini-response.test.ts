import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateAounReply } from "@/lib/ai.server";
const provider = vi.hoisted(() => ({ fetch: vi.fn() }));
const gateway = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", async (original) => ({
  ...(await original<typeof import("@lovable.dev/ai-gateway")>()),
  streamResponse: gateway.stream,
}));
const output = {
  reply: "Use your fifteen minutes each evening.",
  plan: {
    title: "Study plan",
    titleAr: "خطة الدراسة",
    steps: ["Study for 15 minutes"],
    stepsAr: ["ادرس لمدة ١٥ دقيقة"],
  },
};
const input = {
  lang: "en" as const,
  messages: [
    { role: "user" as const, text: "I am a beginner." },
    { role: "assistant" as const, text: "How much time do you have?" },
    { role: "user" as const, text: "Help me study for 15 minutes each evening." },
  ],
};
const endpoint =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const originalGeminiKey = process.env["GEMINI_API_KEY"];
const originalGatewayKey = process.env["LOVABLE_API_KEY"];
const originalProvider = process.env["AOUN_AI_PROVIDER"];
function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "x-request-id": "isolated-gemini-response" },
  });
}
function completed(body: unknown) {
  return {
    candidates: [
      {
        finishReason: "STOP",
        content: { parts: [{ text: JSON.stringify(body) }] },
      },
    ],
  };
}
beforeEach(() => {
  process.env["AOUN_AI_PROVIDER"] = "gemini";
  process.env["GEMINI_API_KEY"] = "test-only";
  delete process.env["LOVABLE_API_KEY"];
  provider.fetch.mockReset();
  gateway.stream.mockReset();
  vi.stubGlobal("fetch", provider.fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (originalGeminiKey === undefined) delete process.env["GEMINI_API_KEY"];
  else process.env["GEMINI_API_KEY"] = originalGeminiKey;
  if (originalGatewayKey === undefined) delete process.env["LOVABLE_API_KEY"];
  else process.env["LOVABLE_API_KEY"] = originalGatewayKey;
  if (originalProvider === undefined) delete process.env["AOUN_AI_PROVIDER"];
  else process.env["AOUN_AI_PROVIDER"] = originalProvider;
});
describe("AOUN Gemini free-tier provider", () => {
  it.each(["en", "ar"] as const)(
    "uses %s and sends the conversation server-side for a bilingual plan",
    async (lang) => {
      provider.fetch.mockResolvedValue(response(completed(output)));
      const messages = input.messages;

      expect(await generateAounReply({ lang, messages })).toEqual({
        ok: true,
        ...output,
        requestId: "isolated-gemini-response",
      });
      expect(provider.fetch).toHaveBeenCalledOnce();
      const [url, options] = provider.fetch.mock.calls[0]!;
      expect(url).toBe(endpoint);
      expect(options.headers).toMatchObject({
        "content-type": "application/json",
        "x-goog-api-key": "test-only",
      });
      expect(url).not.toContain("test-only");
      const body = JSON.parse(String(options.body));
      expect(body.contents).toEqual(
        messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.text }],
        })),
      );
      expect(body.systemInstruction.parts[0].text).toContain(lang === "ar" ? "Arabic" : "English");
      expect(body.generationConfig.responseMimeType).toBe("application/json");
      expect(gateway.stream).not.toHaveBeenCalled();
    },
  );
  it("does not call a paid fallback when the Gemini key is missing", async () => {
    delete process.env["GEMINI_API_KEY"];
    process.env["LOVABLE_API_KEY"] = "test-only";

    await expect(generateAounReply(input)).resolves.toEqual({
      ok: false,
      code: "configuration_error",
    });
    expect(provider.fetch).not.toHaveBeenCalled();
    expect(gateway.stream).not.toHaveBeenCalled();
  });
  it("classifies free-tier quota errors without retrying", async () => {
    provider.fetch.mockResolvedValue(response({}, 429));

    await expect(generateAounReply(input)).resolves.toEqual({
      ok: false,
      code: "rate_limited",
    });
    expect(provider.fetch).toHaveBeenCalledOnce();
  });
  it("rejects blocked or invalid provider output", async () => {
    provider.fetch.mockResolvedValue(
      response({ promptFeedback: { blockReason: "SAFETY" }, candidates: [] }),
    );
    await expect(generateAounReply(input)).resolves.toEqual({
      ok: false,
      code: "content_filter",
    });

    provider.fetch.mockResolvedValue(
      response(
        completed({
          reply: "Plan with mismatched translations",
          plan: { title: "Study", titleAr: "دراسة", steps: ["Read"], stepsAr: [] },
        }),
      ),
    );
    await expect(generateAounReply(input)).resolves.toEqual({
      ok: false,
      code: "unknown",
    });
  });
  it("preserves a normal reply without inventing a task", async () => {
    provider.fetch.mockResolvedValue(response(completed({ reply: "Hello!", plan: null })));

    await expect(generateAounReply(input)).resolves.toMatchObject({
      ok: true,
      reply: "Hello!",
      plan: null,
    });
  });
});
