"use client";

import { useState } from "react";
import { ArrowIcon } from "@/components/icons";
import { Tilt } from "@/components/tilt";
import { Chip, CheckIcon, CrossIcon, pillStyle } from "@/components/ui";
import { brand } from "@/lib/brand";
import { captain, type CrewMember, crew, crewByRole } from "@/lib/crew";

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

function StatusChip({ member }: { member: CrewMember }) {
  return member.status === "demo" ? <Chip tone="green">Runs in the demo graph</Chip> : <Chip tone="grey">Contract defined</Chip>;
}

function MemberCard({ member, highlighted }: { member: CrewMember; highlighted: boolean }) {
  return (
    <Tilt
      as="li"
      max={10}
      className={`glass flex flex-col gap-4 rounded-card p-5 transition-[outline-color] ${highlighted ? "outline-3 outline-offset-2 outline-primary-bright" : "outline-3 outline-transparent"}`}
    >
      <div className="flex items-center gap-3.5">
        <span aria-hidden="true" className={`orb pop size-14 text-xl font-bold ${member.orb}`}>
          <span>{member.name[0]}</span>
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

export function CrewBoard() {
  const [picked, setPicked] = useState<number | null>(0);
  const route = picked === null ? null : crewByRole(sampleQuestions[picked].role);

  return (
    <div className="flex flex-col gap-6">
      {/* Captain */}
      <Tilt as="section" max={5} className="glass rise overflow-hidden rounded-[2rem] p-6 sm:p-8">
        <div aria-labelledby="captain-name" role="group" className="flex flex-wrap items-center gap-6 sm:gap-8">
          <span aria-hidden="true" className={`orb pop bob size-28 text-4xl font-bold sm:size-32 ${captain.orb}`}>
            <span>{captain.name[0]}</span>
          </span>
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="green">Captain · orchestrator</Chip>
              <StatusChip member={captain} />
            </div>
            <h2 id="captain-name" className="text-3xl font-bold tracking-tight">{captain.name}</h2>
            <p className="max-w-xl leading-relaxed text-muted-foreground">{captain.summary}</p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {captain.does.map((d) => (
                <li key={d} className="flex gap-2"><CheckIcon />{d}</li>
              ))}
            </ul>
          </div>
          <div className="pop hidden flex-none lg:block">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">Routes to</p>
            <ul className="grid grid-cols-3 gap-x-5 gap-y-3">
              {crew.map((m, i) => (
                <li key={m.name} className="flex flex-col items-center gap-1.5">
                  <span aria-hidden="true" className={`orb orb-hover size-12 text-base font-bold ${m.orb} ${["bob", "bob-slow", "bob-late"][i % 3]}`}>
                    <span>{m.name[0]}</span>
                  </span>
                  <span className="text-xs font-semibold">{m.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Tilt>

      {/* Route simulator */}
      <section aria-labelledby="route-title" className="glass rise flex flex-col gap-4 rounded-card p-6">
        <div className="flex flex-col gap-1">
          <h2 id="route-title" className="text-base font-semibold">Follow a question through the crew</h2>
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
                { m: captain, verb: "routes" },
                { m: route, verb: "handles it" },
                { m: crewByRole("safety_escalation") ?? captain, verb: "checks the answer" },
              ].map(({ m, verb }, i) => (
                <li key={`${m.name}-${verb}`} className="flex items-center gap-2.5 sm:gap-3">
                  <span key={`${picked}-${i}`} className="rise flex items-center gap-2.5 rounded-full bg-surface/70 py-1.5 pl-1.5 pr-4" style={{ animationDelay: `${i * 120}ms` }}>
                    <span aria-hidden="true" className={`orb size-10 text-sm font-bold ${m.orb}`}><span>{m.name[0]}</span></span>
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
              Design preview: {route.name}&apos;s path isn&apos;t built yet. Only Nami&apos;s path runs today, as a
              deterministic demo with no AI model.
            </p>
          )}
        </div>
      </section>

      {/* Crew grid */}
      <section aria-labelledby="crew-grid-title" className="flex flex-col gap-4">
        <h2 id="crew-grid-title" className="text-base font-semibold">The specialists</h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {crew.map((m) => (
            <MemberCard key={m.name} member={m} highlighted={route?.name === m.name} />
          ))}
        </ul>
      </section>
    </div>
  );
}
