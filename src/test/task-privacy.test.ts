import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
describe("isolated PostgreSQL task privacy", () => {
  it("enforces ownership, cross-device restoration and idempotent progress without live accounts", () => {
    const output = execFileSync("bash", ["scripts/test-task-privacy.sh"], {
      encoding: "utf8",
      timeout: 30000,
    });
    expect(output).toContain("ISOLATED PRIVACY CHECKS PASSED");
  }, 35000);
});
