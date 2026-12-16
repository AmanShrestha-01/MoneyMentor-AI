"use client";

import { useEffect, useState } from "react";
import { buttonStyles, CheckIcon, CrossIcon, Note } from "@/components/ui";
import { brand } from "@/lib/brand";
import {
  type Component,
  components,
  type Scenario,
  type StepStatus,
  scenarios,
  stages,
} from "@/lib/how-it-works";

const STEP_MS = 1700;
const lastIndex = stages.length - 1;

const componentStyle: Record<Component, string> = {
  browser: "bg-muted text-foreground",
  nextjs: "bg-accent text-accent-foreground",
  fastapi: "bg-primary text-primary-foreground",
  claude: "bg-notice text-notice-foreground",
  python: "bg-primary-soft text-primary",
};

const statusMeta: Record<StepStatus, { label: string; text: string }> = {
  pass: { label: "Passed", text: "text-primary" },
  act: { label: "Acted", text: "text-accent-foreground" },
  skip: { label: "Skipped", text: "text-muted-foreground" },
  stop: { label: "Stopped here", text: "text-notice-foreground" },
  unreached: { label: "Not reached", text: "text-muted-foreground" },
};

function StatusIcon({ status }: { status: StepStatus }) {
  if (status === "pass") return <CheckIcon />;
  if (status === "stop") return <CrossIcon className="text-notice-foreground" />;
  if (status === "act") {
    return <span aria-hidden="true" className="mt-1.5 size-2.5 flex-none rounded-full bg-accent-foreground" />;
  }
  return <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 flex-none rounded bg-muted-foreground" />;
}

function ComponentChip({ component }: { component: Component }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${componentStyle[component]}`}>
      {components[component].label}
    </span>
  );
}

export function PipelineDemo() {
  const [scenario, setScenario] = useState<Scenario>(scenarios[0]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Advance one stage at a time while playing; stop at the end.
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      const next = Math.min(step + 1, lastIndex);
      setStep(next);
      if (next === lastIndex) setPlaying(false);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step]);

  function chooseScenario(next: Scenario) {
    setScenario(next);
    setStep(0);
    setPlaying(false);
  }

  function togglePlay() {
    if (playing) return setPlaying(false);
    if (step === lastIndex) setStep(0);
    setPlaying(true);
  }

  function goTo(index: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(lastIndex, index)));
  }

  const stage = stages[step];
  const current = scenario.steps[stage.id];
  const finished = step === lastIndex;

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Scenarios" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {scenarios.map((s) => {
          const selected = s.id === scenario.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={selected}
              onClick={() => chooseScenario(s)}
              className={`flex flex-col gap-1 rounded-card border-2 p-4 text-left ${
                selected ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted"
              }`}
            >
              <span className="font-semibold">{s.title}</span>
              <span className="text-sm text-muted-foreground">{s.summary}</span>
            </button>
          );
        })}
      </div>

      <section aria-label="The student's message" className="flex flex-col gap-2 rounded-card border border-border bg-card p-5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The student types</span>
        <p className="max-w-2xl self-start rounded-[16px_16px_16px_4px] bg-primary px-4 py-3 leading-relaxed text-primary-foreground">
          {scenario.message}
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={togglePlay} className={buttonStyles.primary}>
          {playing ? "Pause" : finished ? "Replay" : step === 0 ? "Play the walkthrough" : "Resume"}
        </button>
        <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} className={`${buttonStyles.secondary} disabled:cursor-not-allowed disabled:opacity-50`}>
          Previous step
        </button>
        <button type="button" onClick={() => goTo(step + 1)} disabled={finished} className={`${buttonStyles.secondary} disabled:cursor-not-allowed disabled:opacity-50`}>
          Next step
        </button>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          Step {step + 1} of {stages.length}
        </span>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <ol aria-label="Pipeline stages" className="flex min-w-0 flex-[1_1_340px] flex-col gap-1.5 rounded-card border border-border bg-card p-3">
          {stages.map((s, i) => {
            const revealed = i <= step;
            const status = scenario.steps[s.id].status;
            const meta = statusMeta[status];
            const active = i === step;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={active ? "step" : undefined}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left ${
                    active ? "bg-primary-soft ring-2 ring-primary" : "hover:bg-muted"
                  } ${revealed && status !== "unreached" ? "" : "opacity-60"}`}
                >
                  <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-muted text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm font-semibold">{s.name}</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <ComponentChip component={s.runsIn} />
                      {s.inWorkflow && (
                        <span className="rounded-full border border-dashed border-muted-foreground px-2 py-0.5 text-xs text-muted-foreground">
                          n8n
                        </span>
                      )}
                    </span>
                  </span>
                  {revealed ? (
                    <span className={`flex flex-none items-start gap-1.5 text-xs font-semibold ${meta.text}`}>
                      <StatusIcon status={status} />
                      <span className="mt-0.5">{meta.label}</span>
                    </span>
                  ) : (
                    <span className="sr-only">Not yet shown</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        {/* On narrow screens the detail comes first, so Play shows what's happening without scrolling. */}
        <section aria-live="polite" aria-labelledby="stage-title" className="order-first flex min-w-0 flex-[999_1_420px] flex-col gap-4 rounded-card border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-6 lg:order-none">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step {step + 1} · {stage.sprint}
            </p>
            <h2 id="stage-title" className="text-xl font-bold tracking-tight">{stage.name}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <ComponentChip component={stage.runsIn} />
              <span className={`text-sm font-semibold ${statusMeta[current.status].text}`}>
                {statusMeta[current.status].label}
              </span>
            </div>
          </div>
          <p className="leading-relaxed">{current.detail}</p>
          {current.payload && (
            <pre className="overflow-x-auto rounded-xl bg-foreground p-4 text-[13px] leading-relaxed text-background">
              <code>{current.payload}</code>
            </pre>
          )}
          {current.why && (
            <Note>
              <strong className="font-semibold">Why this step exists:</strong> {current.why}
            </Note>
          )}
          {stage.inWorkflow && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Steps 5–8 run as one n8n workflow (planned). Every tool call inside it goes back through FastAPI, so the
              workflow can never skip a permission check.
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="reply-title" className="flex flex-col gap-3 rounded-card border border-border bg-card p-5 sm:p-6">
        <h2 id="reply-title" className="font-semibold">What the student sees</h2>
        {finished ? (
          <p className="max-w-2xl rounded-[4px_16px_16px_16px] bg-muted px-4 py-3.5 leading-relaxed">
            <span className="mb-1 block text-xs font-semibold text-muted-foreground">{brand.assistantName}</span>
            {scenario.reply}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Play through to the last step to see {brand.assistantName}&apos;s reply.
          </p>
        )}
      </section>

      <section aria-labelledby="legend-title" className="flex flex-col gap-3">
        <h2 id="legend-title" className="font-semibold">Who does what</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(components) as Component[]).map((c) => (
            <li key={c} className="flex flex-col items-start gap-2 rounded-xl border border-border bg-card p-4">
              <ComponentChip component={c} />
              <span className="text-sm leading-relaxed">{components[c].role}</span>
            </li>
          ))}
          <li className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-muted-foreground bg-card p-4">
            <span className="rounded-full border border-dashed border-muted-foreground px-2.5 py-0.5 text-xs font-semibold">n8n</span>
            <span className="text-sm leading-relaxed">Runs the multi-step workflow and retries; holds no permissions</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
