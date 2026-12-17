import Link from "next/link";
import { Suspense } from "react";
import { ApiStatusBadge } from "@/components/api-status";
import { HeroScene } from "@/components/hero-scene";
import {
  ArrowDownIcon,
  ArrowIcon,
  ArrowUpIcon,
  BookIcon,
  BusIcon,
  CalculatorIcon,
  ChatIcon,
  FoodIcon,
  FunIcon,
  HelpIcon,
  LearnIcon,
  LockIcon,
  PhoneIcon,
  RentIcon,
  ShieldIcon,
  SparkIcon,
} from "@/components/icons";
import { BudgetCard, Coin } from "@/components/money-3d";
import { BalanceChart, SpendingDonut } from "@/components/money-charts";
import { Tilt } from "@/components/tilt";
import { brand } from "@/lib/brand";
import { calculateCashFlow, formatMoney } from "@/lib/calculators";
import { allRoles } from "@/lib/roles";
import { demoStudent } from "@/lib/demo-fixtures";

const categoryIcon = { rent: RentIcon, food: FoodIcon, fun: FunIcon, transport: BusIcon, phone: PhoneIcon };

const actions = [
  { href: "/chat", title: `Ask ${brand.assistantName}`, blurb: "Money questions, answered simply", Icon: ChatIcon, orb: "orb-green" },
  { href: "/decision-lab", title: "Check a purchase", blurb: "Can I afford it?", Icon: CalculatorIcon, orb: "orb-amber" },
  { href: "/learning", title: "Learn", blurb: "Five-minute lessons", Icon: LearnIcon, orb: "orb-violet" },
  { href: "/resources", title: "Get help", blurb: "Verified campus support", Icon: HelpIcon, orb: "orb-sky" },
];

export default function DashboardPage() {
  const { firstName, progress, recommendedLesson, month, spending, streakDays } = demoStudent;
  // Same tested arithmetic as the Decision Lab (whole cents internally).
  const snapshot = calculateCashFlow({ available: month.income, obligations: month.spent, purchase: 0 });
  const spentPct = Math.round((month.spent / month.income) * 100);
  const lessonsDone = progress.reduce((sum, t) => sum + t.lessonsCompleted, 0);
  const lessonsTotal = progress.reduce((sum, t) => sum + t.lessonsTotal, 0);
  const learnPct = Math.round((lessonsDone / lessonsTotal) * 100);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Home</h1>

      {/* ---------- Balance + 3D scene ---------- */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="balance-title" className="glass-emerald rise flex flex-col gap-5 rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-white/75">Hi {firstName} 👋</p>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15">
              <span aria-hidden="true" className="live-dot size-2 rounded-full bg-mint" />
              Sample month · fictional data
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <h2 id="balance-title" className="text-sm font-medium text-white/75">Left this month</h2>
            <p className="flex items-baseline gap-1 text-6xl font-bold tracking-tight sm:text-7xl">
              <span className="sr-only">{formatMoney(snapshot.remaining)}</span>
              <span aria-hidden="true">
                $<span className="count" style={{ "--to": snapshot.remaining } as React.CSSProperties} />
              </span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/10">
                <ArrowDownIcon className="size-4 text-mint" />
                In {formatMoney(month.income)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/10">
                <ArrowUpIcon className="size-4 text-white/80" />
                Out {formatMoney(month.spent)}
              </span>
            </div>
          </div>

          <BalanceChart
            income={month.income}
            spending={spending}
            label={`Balance over the sample month: starts at ${formatMoney(month.income)}, drops after rent, ends at ${formatMoney(snapshot.remaining)}.`}
          />

          <div className="flex flex-wrap gap-3">
            <Link href="/decision-lab" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-emerald-deep shadow-[0_10px_24px_rgb(0_0_0/0.25)] transition-transform hover:-translate-y-0.5">
              <CalculatorIcon className="size-[18px]" />
              Check a purchase
            </Link>
            <Link href="/chat" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white/20">
              <ChatIcon className="size-[18px]" />
              Ask {brand.assistantName}
            </Link>
          </div>
        </section>

        <section aria-labelledby="milo-title" className="glass rise flex flex-col items-center justify-between gap-6 overflow-hidden rounded-[2rem] p-6 [animation-delay:100ms] sm:p-8">
          <HeroScene
            className="grid w-full place-items-center py-8"
            layers={[
              { node: <Coin size={72} />, style: { left: "2%", top: "-2%" }, depth: 26 },
              { node: <Coin size={50} green delay={-2.5} />, style: { right: "4%", top: "6%" }, depth: 18 },
              { node: <Coin size={40} delay={-4.5} />, style: { right: "10%", bottom: "-4%" }, depth: 30 },
              { node: <span className="orb orb-violet bob-slow block size-9" />, style: { left: "8%", bottom: "4%" }, depth: 14 },
              { node: <span className="orb orb-sky bob-late block size-6" />, style: { left: "46%", top: "-6%" }, depth: 10 },
            ]}
          >
            <BudgetCard name={firstName} left={snapshot.remaining} spentPct={spentPct} />
          </HeroScene>
          <div className="flex flex-col items-center gap-1 text-center">
            <h2 id="milo-title" className="font-hand text-6xl leading-none">{brand.assistantName}</h2>
            <p className="text-sm text-muted-foreground">Your money coach. Explains, never decides.</p>
          </div>
        </section>
      </div>

      {/* ---------- Quick actions ---------- */}
      <nav aria-label="Quick actions">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {actions.map(({ href, title, blurb, Icon, orb }, i) => (
            <li key={href} className="rise" style={{ animationDelay: `${150 + i * 60}ms` }}>
              <Tilt max={10} className="glass h-full rounded-card">
                <Link href={href} className="group flex h-full flex-col gap-4 rounded-card p-5">
                  <span className={`icon-tile pop size-12 ${orb}`}>
                    <Icon className="size-6" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="flex items-center justify-between font-semibold">
                      {title}
                      <ArrowIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </span>
                    <span className="text-sm text-muted-foreground">{blurb}</span>
                  </span>
                </Link>
              </Tilt>
            </li>
          ))}
        </ul>
      </nav>

      {/* ---------- Spending + learning ---------- */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="spend-title" className="glass rise flex flex-col gap-5 rounded-card p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="spend-title" className="text-base font-semibold">Where it went</h2>
            <span className="text-xs text-muted-foreground">Sample month</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <SpendingDonut
              items={spending}
              total={formatMoney(month.spent)}
              label={`Spending by category: ${spending.map((s) => `${s.category} ${formatMoney(s.amount)}`).join(", ")}.`}
            />
            <ul className="flex min-w-0 flex-[1_1_220px] flex-col gap-2.5">
              {spending.map((s) => {
                const Icon = categoryIcon[s.kind];
                return (
                  <li key={s.kind} className="flex items-center gap-3">
                    <span className="grid size-9 flex-none place-items-center rounded-xl text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]" style={{ background: `var(--cat-${s.kind})` }}>
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex justify-between text-sm">
                        <span className="font-medium">{s.category}</span>
                        <span className="font-semibold tabular-nums">{formatMoney(s.amount)}</span>
                      </span>
                      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <span className="bar-fill block h-full rounded-full" style={{ width: `${(s.amount / month.spent) * 100}%`, background: `var(--cat-${s.kind})`, boxShadow: "none" }} />
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="learn-title" className="glass rise flex flex-col gap-5 rounded-card p-6 [animation-delay:80ms]">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="learn-title" className="text-base font-semibold">Learning</h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <SparkIcon className="size-3.5" />
              {streakDays}-day streak
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span
              role="progressbar"
              aria-label="Lessons finished"
              aria-valuenow={lessonsDone}
              aria-valuemin={0}
              aria-valuemax={lessonsTotal}
              aria-valuetext={`${lessonsDone} of ${lessonsTotal} lessons`}
              className="relative grid size-24 flex-none place-items-center"
            >
              <span aria-hidden="true" className="progress-ring absolute inset-0" style={{ "--p": learnPct } as React.CSSProperties} />
              <span aria-hidden="true" className="orb orb-violet size-[62px] text-sm font-bold">
                <span>{learnPct}%</span>
              </span>
            </span>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <span className="block text-2xl font-bold text-foreground">{lessonsDone}/{lessonsTotal}</span>
              lessons done
            </p>
          </div>
          <Link href="/learning" className="lift group mt-auto flex items-center gap-3 rounded-2xl bg-surface/70 p-3.5">
            <span className="icon-tile orb-emerald size-11">
              <BookIcon className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-xs text-muted-foreground">Up next · {recommendedLesson.minutes} min</span>
              <span className="truncate font-semibold">{recommendedLesson.title}</span>
            </span>
            <ArrowIcon className="size-4 text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        </section>
      </div>

      {/* ---------- Trust + roles ---------- */}
      <section aria-label={`How ${brand.assistantName} works`} className="glass rise flex flex-wrap items-center justify-between gap-4 rounded-card px-6 py-5">
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <li className="flex items-center gap-2"><LockIcon className="size-[18px] text-primary" />No bank access</li>
          <li className="flex items-center gap-2"><ShieldIcon className="size-[18px] text-primary" />You make every decision</li>
          <li className="flex items-center gap-2"><SparkIcon className="size-[18px] text-primary" />Math done by tested code</li>
        </ul>
        <Link href="/roles" className="group flex items-center gap-3">
          <span className="flex -space-x-2.5">
            {allRoles.map((m, i) => (
              <span
                key={m.role}
                aria-hidden="true"
                className={`orb size-8 ring-2 ring-surface transition-transform duration-300 group-hover:-translate-y-1 ${m.orb}`}
                style={{ transitionDelay: `${i * 35}ms` }}
              />
            ))}
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold text-primary">
            See the seven roles
            <ArrowIcon className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>&ldquo;{firstName}&rdquo; and all amounts are fictional.</span>
        <Suspense fallback={<span role="status">Checking API status…</span>}>
          <ApiStatusBadge />
        </Suspense>
      </div>
    </div>
  );
}
