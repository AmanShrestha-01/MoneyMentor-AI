"use client";

import { useState } from "react";
import { ArrowIcon } from "@/components/icons";
import { Tilt } from "@/components/tilt";
import { Chip, CheckIcon, CrossIcon, pillStyle } from "@/components/ui";
import { brand } from "@/lib/brand";
import { RoleIcon } from "@/components/role-icon";
import { type AgentRole, orchestrator, roleByValue, workers } from "@/lib/roles";

// Illustration of routing only: the orchestrator picks one worker, and every answer
// passes the safety check. In Milestone 1 only the decision-support path runs (as a
// deterministic demo graph); the other routes show the intended design.
const sampleQuestions = [
  { q: "Can I afford a $120 purchase this week?", role: "decision_support" },
  { q: "What should I learn next?", role: "learning_planning" },
  { q: "I can't cover groceries this month.", role: "resource_navigation" },
  { q: "Remind me to pause before big purchases.", role: "behavioral_support" },
  { q: "Change my goal to saving $300.", role: "learner_profile" },
] as const;

function StatusChip({ member }: { member: AgentRole }) {
  return member.status === "demo" ? <Chip tone="green">Runs in the demo graph</Chip> : <Chip tone="grey">Contract defined</Chip>;
}

function RoleCard({ member, highlighted }: { member: AgentRole; highlighted: boolean }) {
  return (
    <Tilt
      as="li"
      max={10}
      className={`glass flex flex-col gap-4 rounded-card p-5 transition-[outline-color] ${highlighted ? "outline-3 outline-offset-2 outline-primary-bright" : "outline-3 outline-transparent"}`}
    >
      <div className="flex items-center gap-3.5">
        <span aria-hidden="true" className={`orb pop size-14 ${member.orb}`}>
          <RoleIcon icon={member.icon} className="size-7" />
        </span>
        <div className="flex min-w-0 flex-col">
          <h3 className="text-lg font-bold leading-tight">{member.name}</h3>
          <span className="text-sm text-muted-foreground">{member.title}</span>
        </div>
      </div>
      <p className="text-sm leading-relaxed">{member.summary}</p>
      <ul className="flex flex-col gap-1.5 text-sm leading-relaxed">
        {member.does.map((d) => (
          <li key={d} className="flex gap-2"><CheckIcon />{d}</li>
        ))}
        <li className="flex gap-2 text-muted-foreground"><CrossIcon />Never: {member.never}</li>
      </ul>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>
          Role <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{member.role}</code>
        </span>
        <StatusChip member={member} />
      </div>
    </Tilt>
  );
}

export function RolesBoard() {
  const [picked, setPicked] = useState<number | null>(0);
  const route = picked === null ? null : roleByValue(sampleQuestions[picked].role);

  return (
    <div className="flex flex-col gap-6">
      {/* Orchestrator */}
      <Tilt as="section" max={5} className="glass rise overflow-hidden rounded-[2rem] p-6 sm:p-8">
        <div aria-labelledby="orchestrator-name" role="group" className="flex flex-wrap items-center gap-6 sm:gap-8">
          <span aria-hidden="true" className={`orb pop bob size-28 sm:size-32 ${orchestrator.orb}`}>
            <RoleIcon icon={orchestrator.icon} className="size-12 sm:size-14" />
          </span>
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="green">Routes every question</Chip>
              <StatusChip member={orchestrator} />
            </div>
            <h2 id="orchestrator-name" className="text-3xl font-bold tracking-tight">{orchestrator.name}</h2>
            <p className="max-w-xl leading-relaxed text-muted-foreground">{orchestrator.summary}</p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {orchestrator.does.map((d) => (
                <li key={d} className="flex gap-2"><CheckIcon />{d}</li>
              ))}
            </ul>
          </div>
          <div className="pop hidden flex-none lg:block">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">Routes to</p>
            <ul className="grid grid-cols-3 gap-x-5 gap-y-5">
              {workers.map((m, i) => (
                <li key={m.name} className="flex flex-col items-center gap-1.5">
                  <span aria-hidden="true" className={`orb orb-hover size-12 ${m.orb} ${["bob", "bob-slow", "bob-late"][i % 3]}`}>
                    <RoleIcon icon={m.icon} className="size-6" />
                  </span>
                  <span className="max-w-20 text-center text-xs font-semibold leading-tight">{m.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Tilt>

      {/* Route simulator */}
      <section aria-labelledby="route-title" className="glass rise flex flex-col gap-4 rounded-card p-6">
        <div className="flex flex-col gap-1">
          <h2 id="route-title" className="text-base font-semibold">Follow a question through the roles</h2>
          <p className="text-sm text-muted-foreground">Pick a question to see who would handle it.</p>
        </div>
        <div role="group" aria-label="Sample questions" className="flex flex-wrap gap-2">
          {sampleQuestions.map((s, i) => (
            <button key={s.q} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)} className={pillStyle(picked === i)}>
              {s.q}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="min-h-[92px]">
          {route ? (
            <ol aria-label="Route" className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {[
                { m: orchestrator, verb: "routes" },
                { m: route, verb: "handles it" },
                { m: roleByValue("safety_escalation") ?? orchestrator, verb: "checks the answer" },
              ].map(({ m, verb }, i) => (
                <li key={`${m.name}-${verb}`} className="flex items-center gap-2.5 sm:gap-3">
                  <span key={`${picked}-${i}`} className="rise flex items-center gap-2.5 rounded-full bg-surface/70 py-1.5 pl-1.5 pr-4" style={{ animationDelay: `${i * 120}ms` }}>
                    <span aria-hidden="true" className={`orb size-10 ${m.orb}`}><RoleIcon icon={m.icon} className="size-5" /></span>
                    <span className="flex flex-col leading-tight">
                      <span className="text-sm font-semibold">{m.name}</span>
                      <span className="text-xs text-muted-foreground">{verb}</span>
                    </span>
                  </span>
                  {i < 2 && <ArrowIcon className="size-5 text-muted-foreground" />}
                </li>
              ))}
              <li className="flex items-center gap-2.5 text-sm font-semibold">
                <ArrowIcon className="size-5 text-muted-foreground" />
                {brand.assistantName} replies to you
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No question picked yet.</p>
          )}
          {route && route.status !== "demo" && (
            <p className="mt-3 text-xs text-muted-foreground">
              Design preview: the {route.name} path isn&apos;t built yet. Only the Decision Support path runs today, as a
              deterministic demo with no AI model.
            </p>
          )}
        </div>
      </section>

      {/* Specialist roles */}
      <section aria-labelledby="roles-grid-title" className="flex flex-col gap-4">
        <h2 id="roles-grid-title" className="text-base font-semibold">The six specialist roles</h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((m) => (
            <RoleCard key={m.role} member={m} highlighted={route?.role === m.role} />
          ))}
        </ul>
      </section>
    </div>
  );
}
