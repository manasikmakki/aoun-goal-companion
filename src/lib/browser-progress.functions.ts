import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
export const readBrowserProgress = createServerFn({ method: "POST" }).handler(async () => {
  const { readProgress } = await import("./browser-progress.server");
  return readProgress();
});
export const advanceBrowserProgress = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      taskId: z.number().int().min(1).max(4),
      expectedDone: z.number().int().min(0).max(5),
    }),
  )
  .handler(async ({ data }) => {
    const { advanceProgress } = await import("./browser-progress.server");
    return advanceProgress(data);
  });
