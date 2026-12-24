import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chatInputSchema } from "./ai-schema";
export const askAoun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(chatInputSchema)
  .handler(async ({ data }) => {
    const { generateAounReply } = await import("./ai.server");
    return generateAounReply(data);
  });
