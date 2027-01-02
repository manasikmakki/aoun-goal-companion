import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateAounReply } from "@/lib/ai.server";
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
function stream(events: unknown[]) {
  gateway.stream.mockResolvedValue(
    (async function* () {
      for (const event of events) yield event;
    })(),
  );
}
const delta = (text: string) => ({ type: "response.output_text.delta", delta: text });
const complete = {
  type: "response.completed",
  response: { status: "completed", id: "isolated-response" },
};
const input = {
  lang: "en" as const,
  messages: [{ role: "user" as const, text: "Help me study for 15 minutes each evening." }],
};
const originalGatewayKey = process.env["LOVABLE_API_KEY"];
const originalProvider = process.env["AOUN_AI_PROVIDER"];
beforeEach(() => {
  process.env["AOUN_AI_PROVIDER"] = "lovable";
  process.env["LOVABLE_API_KEY"] = "test-only";
  gateway.stream.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  if (originalGatewayKey === undefined) delete process.env["LOVABLE_API_KEY"];
  else process.env["LOVABLE_API_KEY"] = originalGatewayKey;
  if (originalProvider === undefined) delete process.env["AOUN_AI_PROVIDER"];
  else process.env["AOUN_AI_PROVIDER"] = originalProvider;
});
describe("AOUN real-response processing", () => {
  it("reports missing gateway credentials without sending a request", async () => {
    delete process.env["LOVABLE_API_KEY"];

    await expect(generateAounReply(input)).resolves.toEqual({
      ok: false,
      code: "configuration_error",
    });
    expect(gateway.stream).not.toHaveBeenCalled();
  });

  it.each(["en", "ar"] as const)(
    "uses %s and the full conversation for a completed bilingual plan",
    async (lang) => {
      const json = JSON.stringify(output);
      stream([delta(json.slice(0, 20)), delta(json.slice(20)), complete]);
      const messages = [
        { role: "user" as const, text: "I am a beginner." },
        { role: "assistant" as const, text: "How much time do you have?" },
        ...input.messages,
      ];
      expect(await generateAounReply({ lang, messages })).toEqual({
        ok: true,
        ...output,
        requestId: "isolated-response",
      });
      expect(gateway.stream).toHaveBeenCalledOnce();
      expect(gateway.stream.mock.calls[0]?.[0]).toMatchObject({
        model: "openai/gpt-6-astra",
        input: messages.map((m) => ({ role: m.role, content: m.text })),
      });
      expect(gateway.stream.mock.calls[0]?.[0].instructions).toContain(
        lang === "ar" ? "Arabic" : "English",
      );
    },
  );
  it("does not return or save unfinished output", async () => {
    stream([delta(JSON.stringify(output)), { type: "response.incomplete" }]);
    expect(await generateAounReply(input)).toEqual({ ok: false, code: "unknown" });
  });
  it("discards refused output even when JSON was delivered", async () => {
    stream([
      delta(JSON.stringify(output)),
      { type: "response.refusal.delta", delta: "Cannot assist" },
      complete,
    ]);
    expect(await generateAounReply(input)).toEqual({ ok: false, code: "content_filter" });
  });
  it("rejects mismatched bilingual step counts", async () => {
    stream([delta(JSON.stringify({ ...output, plan: { ...output.plan, stepsAr: [] } })), complete]);
    expect(await generateAounReply(input)).toEqual({ ok: false, code: "unknown" });
  });
  it("does not resend an ambiguous failure", async () => {
    gateway.stream.mockRejectedValue(new Error("Connection lost"));
    expect(await generateAounReply(input)).toEqual({ ok: false, code: "unknown" });
    expect(gateway.stream).toHaveBeenCalledOnce();
  });
  it("returns normal conversation without inventing a task", async () => {
    stream([delta(JSON.stringify({ reply: "Hello!", plan: null })), complete]);
    expect(await generateAounReply(input)).toEqual({
      ok: true,
      reply: "Hello!",
      plan: null,
      requestId: "isolated-response",
    });
  });
});
