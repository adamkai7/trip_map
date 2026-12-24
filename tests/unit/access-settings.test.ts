import { describe, expect, it } from "vitest";
import { accessSettings } from "@/lib/access-sync";

describe("accessSettings", () => {
  it("means nobody when the settings are unset", () => {
    expect(accessSettings({})).toEqual({ superEmail: "", ownerEmails: [] });
  });

  it("trims, lowercases and removes blanks and repeats", () => {
    expect(
      accessSettings({
        SUPER_ADMIN_EMAIL: "  Boss@Example.TEST ",
        ALLOWED_OWNER_EMAILS: "a@example.test, ,B@example.test,a@example.test,",
      }),
    ).toEqual({ superEmail: "boss@example.test", ownerEmails: ["a@example.test", "b@example.test"] });
  });
});
