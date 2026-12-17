// Run with: npm test
// The page shows the backend's seven agent roles with plain functional names. This test reads
// the backend contract source so the two cannot drift apart: a renamed role, a missing role,
// a name that no longer matches its function, or a "Runs in the demo graph" badge on a role
// that is only a contract all fail here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { allRoles, orchestrator, roleByValue } from "./roles.ts";

const contracts = readFileSync(new URL("../../../../services/api/app/agents/contracts.py", import.meta.url), "utf8");

// class Role(StrEnum):  ORCHESTRATOR = "orchestrator" ...
const roleBlock = contracts.slice(contracts.indexOf("class Role(StrEnum):"), contracts.indexOf("WORKER_ROLES"));
const roleValues = new Map([...roleBlock.matchAll(/^\s+(\w+) = "(\w+)"$/gm)].map((m) => [m[1], m[2]]));

// RoleSpec(Role.X, purpose, contract, tools, may_write, "deterministic_stub" | "contract_only")
const specStatus = new Map(
  [...contracts.matchAll(/RoleSpec\(\s*Role\.(\w+),[\s\S]*?"(deterministic_stub|contract_only)",\s*\)/g)].map((m) => [
    roleValues.get(m[1]),
    m[2],
  ]),
);

// D-029: the display name for each backend role.
const expectedNames: Record<string, string> = {
  orchestrator: "Orchestrator",
  learner_profile: "Learner Profile",
  learning_planning: "Learning Planner",
  decision_support: "Decision Support",
  behavioral_support: "Behavioral Support",
  resource_navigation: "Resource Guide",
  safety_escalation: "Safety",
};

describe("agent roles", () => {
  it("parses seven roles from the backend contract", () => {
    assert.equal(roleValues.size, 7);
    assert.equal(specStatus.size, 7);
  });

  it("shows exactly one entry per backend role", () => {
    assert.deepEqual(
      allRoles.map((r) => r.role).sort(),
      [...roleValues.values()].sort(),
    );
    assert.equal(new Set(allRoles.map((r) => r.icon)).size, allRoles.length);
  });

  it("uses the plain functional name for every role", () => {
    for (const value of roleValues.values()) {
      assert.equal(roleByValue(value)?.name, expectedNames[value], value);
    }
  });

  it("puts the orchestrator first", () => {
    assert.equal(orchestrator.role, "orchestrator");
    assert.equal(allRoles[0], orchestrator);
  });

  it("claims 'runs in the demo graph' only for deterministic stubs", () => {
    for (const r of allRoles) {
      const expected = specStatus.get(r.role) === "deterministic_stub" ? "demo" : "contract";
      assert.equal(r.status, expected, `${r.name} (${r.role})`);
    }
  });
});
