// The crew: friendly display names for the seven agent roles behind the assistant.
// Names are UI labels only. The backend keeps functional role values (see
// services/api/app/agents/contracts.py `Role`), so code, logs, and evals never depend on them.
// `status` must stay truthful: "demo" means the role runs as a deterministic stub in the
// Milestone 1 LangGraph demo; "contract" means only its typed contract exists so far.

export type CrewStatus = "demo" | "contract";

export type CrewMember = {
  name: string;
  role: string; // backend Role enum value
  title: string;
  summary: string;
  does: string[];
  never: string;
  tools: string;
  orb: string; // orb color class from globals.css
  status: CrewStatus;
};

export const captain: CrewMember = {
  name: "Luffy",
  role: "orchestrator",
  title: "Captain · routes every question",
  summary: "Reads what you asked, picks the one crew member who should handle it, and keeps the whole run inside its limits.",
  does: [
    "Chooses which specialist handles a request",
    "Stops a run that reaches its step or tool budget",
    "Always sends the final answer through the safety check",
  ],
  never: "Answers money questions himself or runs tools directly.",
  tools: "None — routing only",
  orb: "orb-green",
  status: "demo",
};

export const crew: CrewMember[] = [
  {
    name: "Nami",
    role: "decision_support",
    title: "Numbers navigator",
    summary: "Compares hypothetical options with you. Asks the budget tool to do the math exactly, in cents.",
    does: ["Asks for the numbers it needs", "Requests the budget calculator", "Lays out options and trade-offs"],
    never: "Decides for you or does arithmetic in its head.",
    tools: "budget_calculator (tested Python, integer cents)",
    orb: "orb-amber",
    status: "demo",
  },
  {
    name: "Chopper",
    role: "safety_escalation",
    title: "Safety check",
    summary: "Reviews every answer with rules written in code, and points you to people who can help when it matters.",
    does: ["Checks scope before an answer is shown", "Flags crisis language for human help", "Can stop an answer outright"],
    never: "Gets outvoted — code rules win over any agent.",
    tools: "Deterministic checks only",
    orb: "orb-rose",
    status: "demo",
  },
  {
    name: "Robin",
    role: "learning_planning",
    title: "Lesson planner",
    summary: "Picks short lessons that connect to goals you set, from the approved lesson library only.",
    does: ["Suggests a next lesson and says why", "Keeps lessons around five minutes"],
    never: "Invents lesson content outside the library.",
    tools: "Lesson catalog (planned)",
    orb: "orb-indigo",
    status: "contract",
  },
  {
    name: "Zoro",
    role: "learner_profile",
    title: "Profile keeper",
    summary: "Proposes updates to your learning profile. Nothing is saved until you say yes.",
    does: ["Proposes profile changes for you to approve", "Respects what you chose not to share"],
    never: "Writes to your profile without recorded consent.",
    tools: "Profile proposals (needs your approval)",
    orb: "orb-emerald",
    status: "contract",
  },
  {
    name: "Usopp",
    role: "behavioral_support",
    title: "Habit coach",
    summary: "Offers small, optional nudges — like a 24-hour pause before a purchase. \u201cNo nudge\u201d is always an option.",
    does: ["Suggests optional reminders", "Respects frequency limits and opt-outs"],
    never: "Pressures, shames, or nags.",
    tools: "Nudge policy (planned)",
    orb: "orb-lime",
    status: "contract",
  },
  {
    name: "Sanji",
    role: "resource_navigation",
    title: "Resource finder",
    summary: "Finds campus and community help from a verified directory — food, housing, aid, counseling.",
    does: ["Searches verified listings", "Explains how to reach each program"],
    never: "Invents listings or guesses whether you're eligible.",
    tools: "Verified resource directory (planned)",
    orb: "orb-sky",
    status: "contract",
  },
];

export const allCrew = [captain, ...crew];

export function crewByRole(role: string): CrewMember | undefined {
  return allCrew.find((m) => m.role === role);
}
