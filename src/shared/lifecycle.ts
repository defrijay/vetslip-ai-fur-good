/**
 * Appeal lifecycle state machine and actor authorization guards.
 */

export type AppealStatus =
  | "draft"
  | "published"
  | "partly_covered"
  | "fully_covered"
  | "proof_submitted"
  | "closed"
  | "flagged"
  | "disputed"
  | "expired";

export type ActorRole = "rescuer" | "donor" | "admin" | "system";

interface TransitionRule {
  from: AppealStatus;
  to: AppealStatus;
  actors: readonly ActorRole[];
}

const TRANSITION_RULES: readonly TransitionRule[] = [
  { from: "draft", to: "published", actors: ["rescuer", "system"] },
  { from: "draft", to: "flagged", actors: ["system"] },
  { from: "flagged", to: "disputed", actors: ["rescuer"] },
  { from: "flagged", to: "published", actors: ["admin"] },
  { from: "flagged", to: "closed", actors: ["admin"] },
  { from: "disputed", to: "published", actors: ["admin"] },
  { from: "disputed", to: "closed", actors: ["admin"] },
  { from: "published", to: "partly_covered", actors: ["donor", "system"] },
  { from: "published", to: "fully_covered", actors: ["donor", "system"] },
  { from: "published", to: "flagged", actors: ["admin", "system"] },
  { from: "published", to: "expired", actors: ["system", "admin"] },
  { from: "partly_covered", to: "partly_covered", actors: ["donor", "system"] },
  { from: "partly_covered", to: "fully_covered", actors: ["donor", "system"] },
  { from: "partly_covered", to: "proof_submitted", actors: ["rescuer"] },
  { from: "partly_covered", to: "flagged", actors: ["admin", "system"] },
  { from: "partly_covered", to: "expired", actors: ["system", "admin"] },
  { from: "fully_covered", to: "proof_submitted", actors: ["rescuer"] },
  { from: "fully_covered", to: "flagged", actors: ["admin", "system"] },
  { from: "proof_submitted", to: "closed", actors: ["admin", "system"] },
  { from: "proof_submitted", to: "flagged", actors: ["admin", "system"] },
  { from: "expired", to: "proof_submitted", actors: ["rescuer"] },
  { from: "expired", to: "closed", actors: ["admin", "system"] },
];

export class InvalidTransitionError extends Error {
  readonly from: AppealStatus;
  readonly to: AppealStatus;
  readonly actor: ActorRole;

  constructor(from: AppealStatus, to: AppealStatus, actor: ActorRole) {
    super(`Lifecycle transition ${from} -> ${to} is not permitted for actor "${actor}".`);
    this.name = "InvalidTransitionError";
    this.from = from;
    this.to = to;
    this.actor = actor;
  }
}

export function canTransition(from: AppealStatus, to: AppealStatus, actor: ActorRole): boolean {
  return TRANSITION_RULES.some((rule) => rule.from === from && rule.to === to && rule.actors.includes(actor));
}

export function assertTransition(from: AppealStatus, to: AppealStatus, actor: ActorRole): void {
  if (!canTransition(from, to, actor)) {
    throw new InvalidTransitionError(from, to, actor);
  }
}

export function canAcceptPledge(status: AppealStatus): boolean {
  return status === "published" || status === "partly_covered";
}
