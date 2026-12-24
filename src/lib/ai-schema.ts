import { z } from "zod";
const step = z.string().trim().min(1).max(1000);
export const planSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    titleAr: z.string().trim().min(1).max(300),
    steps: z.array(step).min(1).max(20),
    stepsAr: z.array(step).min(1).max(20),
  })
  .refine(
    (p) => p.steps.length === p.stepsAr.length,
    "The two language plans must have matching steps",
  );
export type PersonalizedPlan = z.infer<typeof planSchema>;
export const aiOutputSchema = z.object({
  reply: z.string().trim().min(1).max(16000),
  plan: planSchema.nullable(),
});
export const chatInputSchema = z
  .object({
    lang: z.enum(["en", "ar"]),
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().trim().min(1).max(16000),
        }),
      )
      .min(1)
      .max(30),
  })
  .refine((x) => x.messages.at(-1)?.role === "user", "End the conversation with a user message");
export const outputJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    reply: { type: "string" },
    plan: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string" },
            titleAr: { type: "string" },
            steps: { type: "array", items: { type: "string" } },
            stepsAr: { type: "array", items: { type: "string" } },
          },
          required: ["title", "titleAr", "steps", "stepsAr"],
        },
        { type: "null" },
      ],
    },
  },
  required: ["reply", "plan"],
};
export function aiErrorText(code: string, lang: "en" | "ar") {
  const errors: Record<string, [string, string]> = {
    payment_required: [
      "AI credits are unavailable. Please ask the workspace owner to restore credits.",
      "رصيد الذكاء الاصطناعي غير متاح. اطلب من مالك المساحة إضافة رصيد.",
    ],
    rate_limited: [
      "AI is busy. Please wait before trying again.",
      "الذكاء الاصطناعي مشغول. انتظر قبل المحاولة مرة أخرى.",
    ],
    permission_denied: [
      "This AI model is not permitted for this workspace. The owner must restore access.",
      "هذا النموذج غير مسموح لهذه المساحة. يجب على المالك استعادة الوصول.",
    ],
    content_filter: [
      "This request could not be answered safely. No result was saved.",
      "تعذر الرد على هذا الطلب بأمان. لم يتم حفظ أي نتيجة.",
    ],
    authentication_error: [
      "The AI connection needs attention from the workspace owner.",
      "اتصال الذكاء الاصطناعي يحتاج إلى مراجعة من مالك المساحة.",
    ],
    configuration_error: [
      "The AI connection is not configured. Please contact the workspace owner.",
      "اتصال الذكاء الاصطناعي غير معد. تواصل مع مالك المساحة.",
    ],
    unknown: [
      "The request may have reached AI, but no complete result arrived. It was not retried automatically.",
      "قد يكون الطلب وصل إلى الذكاء الاصطناعي، لكن لم تصل نتيجة مكتملة. لم تتم إعادة المحاولة تلقائياً.",
    ],
  };
  const pair = errors[code] ?? errors["unknown"]!;
  return lang === "en" ? pair[0] : pair[1];
}
