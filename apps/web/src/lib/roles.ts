// The seven agent roles behind the assistant, shown with plain functional names (D-029).
// Students talk to the assistant only; these roles work behind it. Each `role` value matches
// services/api/app/agents/contracts.py `Role`, so what the page shows is what the code logs
// and tests. `status` must stay truthful: "demo" means the role runs as a deterministic stub
// in the Milestone 1 LangGraph demo; "contract" means only its typed contract exists so far.
// Kept free of JSX so `node --test` can import it; icons are keys mapped in role-icon.tsx.

export type RoleStatus = "demo" | "contract";

export type RoleIconKey = "route" | "user" | "book" | "calculator" | "heart" | "map" | "shield";

export type AgentRole = {
  name: string; // plain functional display name
  role: string; // backend Role enum value
  icon: RoleIconKey;
  title: string;
  summary: string;
  does: string[];
  never: string;
  tools: string;
  orb: string; // orb color class from globals.css
  status: RoleStatus;
};

export const orchestrator: AgentRole = {
  name: "Orchestrator",
  role: "orchestrator",
  icon: "route",
  title: "Routes every question",
  summary: "Reads what you asked, picks the one role that should handle it, and keeps the whole run inside its limits.",
  does: [
    "Chooses which specialist role handles a request",
    "Stops a run that reaches its step or tool budget",
    "Always sends the final answer through the safety check",
  ],
  never: "Answers money questions itself or runs tools directly.",
  tools: "None — routing only",
  orb: "orb-green",
  status: "demo",
};

export const workers: AgentRole[] = [
  {
    name: "Decision Support",
    role: "decision_support",
    icon: "calculator",
    title: "Compares options",
    summary: "Compares hypothetical options with you. Asks the budget tool to do the math exactly, in cents.",
    does: ["Asks for the numbers it needs", "Requests the budget calculator", "Lays out options and trade-offs"],
    never: "Decides for you or does arithmetic in its head.",
    tools: "budget_calculator (tested Python, integer cents)",
    orb: "orb-amber",
    status: "demo",
  },
  {
    name: "Safety",
    role: "safety_escalation",
    icon: "shield",
    title: "Checks every answer",
    summary: "Reviews every answer with rules written in code, and points you to people who can help when it matters.",
    does: ["Checks scope before an answer is shown", "Flags crisis language for human help", "Can stop an answer outright"],
    never: "Gets outvoted — code rules win over any agent.",
    tools: "Deterministic checks only",
    orb: "orb-rose",
    status: "demo",
  },
  {
    name: "Learning Planner",
    role: "learning_planning",
    icon: "book",
    title: "Picks lessons",
    summary: "Picks short lessons that connect to goals you set, from the approved lesson library only.",
    does: ["Suggests a next lesson and says why", "Keeps lessons around five minutes"],
    never: "Invents lesson content outside the library.",
    tools: "Lesson catalog (planned)",
    orb: "orb-indigo",
    status: "contract",
  },
  {
    name: "Learner Profile",
    role: "learner_profile",
    icon: "user",
    title: "Keeps your profile",
    summary: "Proposes updates to your learning profile. Nothing is saved until you say yes.",
    does: ["Proposes profile changes for you to approve", "Respects what you chose not to share"],
    never: "Writes to your profile without recorded consent.",
    tools: "Profile proposals (needs your approval)",
    orb: "orb-emerald",
    status: "contract",
  },
  {
    name: "Behavioral Support",
    role: "behavioral_support",
    icon: "heart",
    title: "Optional nudges",
    summary: "Offers small, optional nudges — like a 24-hour pause before a purchase. \u201cNo nudge\u201d is always an option.",
    does: ["Suggests optional reminders", "Respects frequency limits and opt-outs"],
    never: "Pressures, shames, or nags.",
    tools: "Nudge policy (planned)",
    orb: "orb-lime",
    status: "contract",
  },
  {
    name: "Resource Guide",
    role: "resource_navigation",
    icon: "map",
    title: "Finds real help",
    summary: "Finds campus and community help from a verified directory — food, housing, aid, counseling.",
    does: ["Searches verified listings", "Explains how to reach each program"],
    never: "Invents listings or guesses whether you're eligible.",
    tools: "Verified resource directory (planned)",
    orb: "orb-sky",
    status: "contract",
  },
];

export const allRoles = [orchestrator, ...workers];

export function roleByValue(role: string): AgentRole | undefined {
  return allRoles.find((r) => r.role === role);
}
