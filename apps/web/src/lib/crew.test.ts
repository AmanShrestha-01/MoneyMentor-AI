// Run with: npm test
// The crew names are UI labels for the backend's seven agent roles. This test reads the
// backend contract source so the two cannot drift apart: a renamed role, a missing crew
// member, or a "Runs in the demo graph" badge on a role that is only a contract all fail here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { allCrew, captain, crewByRole } from "./crew.ts";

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

describe("crew labels", () => {
  it("parses seven roles from the backend contract", () => {
    assert.equal(roleValues.size, 7);
    assert.equal(specStatus.size, 7);
  });

  it("names exactly one crew member per backend role", () => {
    assert.deepEqual(
      allCrew.map((m) => m.role).sort(),
      [...roleValues.values()].sort(),
    );
    assert.equal(new Set(allCrew.map((m) => m.name)).size, allCrew.length);
  });

  it("keeps Luffy as the orchestrator", () => {
    assert.equal(captain.role, "orchestrator");
    assert.equal(crewByRole("orchestrator")?.name, "Luffy");
  });

  it("claims 'runs in the demo graph' only for deterministic stubs", () => {
    for (const member of allCrew) {
      const expected = specStatus.get(member.role) === "deterministic_stub" ? "demo" : "contract";
      assert.equal(member.status, expected, `${member.name} (${member.role})`);
    }
  });
});
