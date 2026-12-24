import { describe, expect, it } from "vitest";
import { copyName, inviteInput, tripInput } from "@/lib/trip-input";

describe("tripInput", () => {
  it("trims the name and turns empty dates into none", () => {
    expect(tripInput.parse({ name: "  Rome ", status: "planning", startDate: "", endDate: null })).toEqual({
      name: "Rome",
      status: "planning",
      startDate: null,
      endDate: null,
    });
  });

  it("refuses a blank name, unknown status, bad date and an end before the start", () => {
    const bad = [
      { name: " ", status: "planning" },
      { name: "x", status: "cancelled" },
      { name: "x", status: "booked", startDate: "2027-02-30" },
      { name: "x", status: "booked", startDate: "2027-05-09", endDate: "2027-05-01" },
    ];
    for (const input of bad) expect(tripInput.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });
});

describe("inviteInput", () => {
  it("lowercases and trims the address", () => {
    expect(inviteInput.parse({ email: "  Friend@Example.TEST ", role: "viewer" }).email).toBe("friend@example.test");
  });

  it("never invites an owner or a non-address", () => {
    expect(inviteInput.safeParse({ email: "a@example.test", role: "owner" }).success).toBe(false);
    expect(inviteInput.safeParse({ email: "not-an-email", role: "editor" }).success).toBe(false);
  });
});

describe("copyName", () => {
  it("stays within 120 characters", () => {
    expect(copyName("Rome")).toBe("Rome (copy)");
    expect(copyName("x".repeat(120))).toHaveLength(120);
  });
});
