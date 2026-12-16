import Link from "next/link";
import { Suspense } from "react";
import { ApiStatusBadge } from "@/components/api-status";
import { ArrowIcon, BookIcon, ChatIcon, SparkIcon } from "@/components/icons";
import { OrbHero } from "@/components/orb-hero";
import { Tilt } from "@/components/tilt";
import { buttonStyles, CheckIcon, Chip, CrossIcon } from "@/components/ui";
import { brand } from "@/lib/brand";
import { calculateCashFlow, formatMoney } from "@/lib/calculators";
import { allCrew } from "@/lib/crew";
import { demoStudent } from "@/lib/demo-fixtures";

const topicOrbs = ["orb-green", "orb-emerald", "orb-indigo", "orb-sky", "orb-lime"];

export default function DashboardPage() {
  const { firstName, progress, goals, recommendedLesson, suggestedQuestions, month, streakDays } = demoStudent;
  // Same tested arithmetic the Decision Lab uses (whole cents internally).
  const snapshot = calculateCashFlow({ available: month.income, obligations: month.spent, purchase: 0 });
  const spentPct = Math.min(100, Math.round((month.spent / month.income) * 100));
  const lessonsDone = progress.reduce((sum, t) => sum + t.lessonsCompleted, 0);
  const lessonsTotal = progress.reduce((sum, t) => sum + t.lessonsTotal, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Home</h1>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Hero */}
        <section aria-labelledby="hello" className="glass rise relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm text-muted-foreground">Welcome back</span>
              <h2 id="hello" className="text-2xl font-bold tracking-tight">{firstName}</h2>
            </div>
            <Chip tone="green">
              <SparkIcon className="mr-1 size-3.5" />
              {streakDays}-day learning streak
            </Chip>
          </div>
          <OrbHero>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/chat" className={buttonStyles.primary}>
                <ChatIcon className="size-[18px]" />
                Ask {brand.assistantName}
              </Link>
              <Link href="/learning" className={buttonStyles.secondary}>
                Continue learning
              </Link>
            </div>
          </OrbHero>
          <p className="text-center text-xs text-muted-foreground">
            Sample data · &ldquo;{firstName}&rdquo; is a fictional student
          </p>
        </section>

        <div className="flex flex-col gap-5">
          {/* This month */}
          <Tilt as="section" className="glass rise rounded-card p-6 [animation-delay:80ms]">
            <div aria-labelledby="month-title" role="group" className="flex flex-col gap-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="month-title" className="text-sm font-semibold text-muted-foreground">This month</h2>
                <Chip tone={snapshot.status === "shortfall" ? "orange" : "green"}>
                  {snapshot.status === "surplus" ? "Surplus" : snapshot.status === "exact" ? "Break-even" : "Shortfall"}
                </Chip>
              </div>
              <p className="pop flex items-baseline gap-2">
                <span className="text-[44px] font-bold leading-none tracking-tight">{formatMoney(snapshot.remaining)}</span>
                <span className="text-sm text-muted-foreground">left after expenses</span>
              </p>
              <div
                role="progressbar"
                aria-label="Share of income spent"
                aria-valuenow={spentPct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-3 overflow-hidden rounded-full bg-muted"
              >
                <div className="bar-fill h-full rounded-full" style={{ width: `${spentPct}%` }} />
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Spent {formatMoney(month.spent)}</span>
                <span>Income {formatMoney(month.income)}</span>
              </div>
              <Link href="/decision-lab" className="text-sm font-semibold text-primary hover:underline">
                Try a what-if in the Decision Lab
              </Link>
            </div>
          </Tilt>

          {/* Continue */}
          <Tilt as="section" className="glass rise rounded-card p-5 [animation-delay:160ms]">
            <div aria-labelledby="next-title" role="group" className="flex items-center gap-4">
              <span aria-hidden="true" className="orb orb-emerald pop size-14">
                <BookIcon className="size-6" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Recommended · {recommendedLesson.minutes} min</span>
                <h2 id="next-title" className="font-semibold leading-snug">{recommendedLesson.title}</h2>
                <span className="text-xs leading-relaxed text-muted-foreground">{recommendedLesson.reason}</span>
              </div>
              <Link href="/learning" className={`${buttonStyles.primary} pop flex-none`}>
                Start
              </Link>
            </div>
          </Tilt>

          {/* Quick ask */}
          <Link href="/chat" className="glass lift rise group flex items-center gap-3 rounded-[1.25rem] px-5 py-4 [animation-delay:240ms]">
            <ChatIcon className="size-5 flex-none text-primary" />
            <span className="flex-1 text-sm">Can I afford a $120 purchase?</span>
            <span className="flex items-center gap-1 text-sm font-semibold text-primary">
              Ask {brand.assistantName}
              <ArrowIcon className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </div>
      </div>

      {/* Learning progress as 3D rings */}
      <section aria-labelledby="progress-title" className="glass rise rounded-card p-6 [animation-delay:120ms]">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="progress-title" className="text-base font-semibold">Learning progress</h2>
          <span className="text-sm text-muted-foreground">
            {lessonsDone} of {lessonsTotal} lessons ·{" "}
            <Link href="/learning" className="font-semibold text-primary hover:underline">See all topics</Link>
          </span>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {progress.map(({ topic, lessonsCompleted, lessonsTotal: total }, i) => {
            const pct = Math.round((lessonsCompleted / total) * 100);
            return (
              <Tilt as="li" key={topic} max={12} className="flex flex-col items-center gap-3 rounded-2xl bg-surface/50 p-4 text-center">
                <span
                  role="progressbar"
                  aria-label={`${topic} progress`}
                  aria-valuenow={lessonsCompleted}
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuetext={`${lessonsCompleted} of ${total} lessons`}
                  className="relative grid size-24 place-items-center"
                >
                  <span aria-hidden="true" className="progress-ring absolute inset-0" style={{ "--p": pct } as React.CSSProperties} />
                  <span aria-hidden="true" className={`orb pop size-[62px] text-sm font-bold ${topicOrbs[i % topicOrbs.length]}`}>
                    <span>{pct}%</span>
                  </span>
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold leading-snug">{topic}</span>
                  <span className="text-xs text-muted-foreground">{lessonsCompleted} of {total} lessons</span>
                </span>
              </Tilt>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section aria-labelledby="ask-title" className="glass rise flex flex-col gap-3 rounded-card p-6 lg:col-span-2">
          <h2 id="ask-title" className="text-base font-semibold">Ask {brand.assistantName}</h2>
          <p className="-mt-1 text-sm text-muted-foreground">Questions students often start with:</p>
          <ul className="flex flex-col gap-2">
            {suggestedQuestions.map((question) => (
              <li key={question}>
                <Link href="/chat" className="lift group flex items-center gap-3 rounded-2xl bg-surface/60 px-4 py-3 text-sm leading-relaxed hover:bg-primary-soft">
                  <span className="flex-1">{question}</span>
                  <ArrowIcon className="size-4 flex-none text-primary transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="goals-title" className="glass rise flex flex-col gap-3 rounded-card p-6">
          <h2 id="goals-title" className="text-base font-semibold">Your goals</h2>
          <ul className="flex flex-col gap-2">
            {goals.map((goal) => (
              <li key={goal.label} className="flex items-start gap-2.5 rounded-2xl bg-primary-soft/70 px-4 py-3 text-sm leading-relaxed">
                <span aria-hidden="true" className="orb orb-green mt-0.5 size-4" />
                {goal.label}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            You set these.{" "}
            <Link href="/privacy" className="font-semibold text-primary hover:underline">Change or remove them</Link> anytime.
          </p>
        </section>
      </div>

      {/* Crew strip */}
      <section aria-labelledby="crew-title" className="glass rise flex flex-wrap items-center justify-between gap-5 rounded-card p-6">
        <div className="flex max-w-md flex-col gap-1">
          <h2 id="crew-title" className="text-base font-semibold">The crew behind {brand.assistantName}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            You talk to {brand.assistantName}. Behind the scenes, Luffy routes your question to one specialist, and Chopper
            checks every answer.
          </p>
        </div>
        <Link href="/crew" className="group flex items-center gap-4 rounded-full py-1 pl-1 pr-2">
          <span className="flex -space-x-3">
            {allCrew.map((m, i) => (
              <span
                key={m.name}
                aria-hidden="true"
                title={m.name}
                className={`orb size-11 ring-2 ring-surface transition-transform duration-300 group-hover:-translate-y-1.5 ${m.orb}`}
                style={{ transitionDelay: `${i * 35}ms` }}
              />
            ))}
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold text-primary">
            Meet the crew
            <ArrowIcon className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </section>

      <section aria-labelledby="rules-title" className="glass rise rounded-card p-6">
        <h2 id="rules-title" className="text-base font-semibold">What {brand.assistantName} will and won&apos;t do</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-2.5 text-sm leading-relaxed sm:grid-cols-2">
          <li className="flex gap-2.5"><CheckIcon />Explain concepts and compare hypothetical scenarios</li>
          <li className="flex gap-2.5 text-muted-foreground"><CrossIcon />Access bank accounts or move money</li>
          <li className="flex gap-2.5"><CheckIcon />Point you to verified campus and community help</li>
          <li className="flex gap-2.5 text-muted-foreground"><CrossIcon />Approve, block, or make purchases</li>
          <li className="flex gap-2.5"><CheckIcon />Let you see, correct, export, and delete your data</li>
          <li className="flex gap-2.5 text-muted-foreground"><CrossIcon />Make financial decisions for you</li>
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Demo student &ldquo;{firstName}&rdquo; is fictional.</span>
        <Suspense fallback={<span role="status">Checking API status…</span>}>
          <ApiStatusBadge />
        </Suspense>
      </div>
    </div>
  );
}
