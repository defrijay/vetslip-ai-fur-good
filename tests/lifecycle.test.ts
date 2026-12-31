import { describe, expect, it } from "vitest";
import {
  InvalidTransitionError,
  assertTransition,
  canAcceptPledge,
  canTransition,
} from "../src/shared/lifecycle.ts";

describe("appeal lifecycle transitions", () => {
  it("allows valid primary workflow transitions", () => {
    expect(canTransition("draft", "published", "rescuer")).toBe(true);
    expect(canTransition("published", "partly_covered", "donor")).toBe(true);
    expect(canTransition("partly_covered", "fully_covered", "donor")).toBe(true);
    expect(canTransition("fully_covered", "proof_submitted", "rescuer")).toBe(true);
    expect(canTransition("proof_submitted", "closed", "admin")).toBe(true);
  });

  it("allows flagging, rescuer dispute, and admin resolution", () => {
    expect(canTransition("draft", "flagged", "system")).toBe(true);
    expect(canTransition("flagged", "disputed", "rescuer")).toBe(true);
    expect(canTransition("disputed", "published", "admin")).toBe(true);
    expect(canTransition("disputed", "closed", "admin")).toBe(true);
  });

  it("blocks unauthorized actor transitions", () => {
    expect(canTransition("flagged", "published", "rescuer")).toBe(false);
    expect(canTransition("draft", "published", "donor")).toBe(false);
    expect(() => assertTransition("flagged", "published", "rescuer")).toThrow(InvalidTransitionError);
    expect(() => assertTransition("closed", "published", "admin")).toThrow(InvalidTransitionError);
  });

  it("gates pledge acceptance strictly to open public states", () => {
    expect(canAcceptPledge("published")).toBe(true);
    expect(canAcceptPledge("partly_covered")).toBe(true);
    expect(canAcceptPledge("draft")).toBe(false);
    expect(canAcceptPledge("flagged")).toBe(false);
    expect(canAcceptPledge("fully_covered")).toBe(false);
    expect(canAcceptPledge("closed")).toBe(false);
  });
});
