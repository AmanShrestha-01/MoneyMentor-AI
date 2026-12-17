"use client";

import { useId, useState } from "react";
import { Card, Note } from "@/components/ui";
import { calculateCashFlow, calculateLoanPayment, formatMoney } from "@/lib/calculators";

// Inputs stay as strings so a student can clear a field while typing; parse on render.
const parseAmount = (value: string) => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

function AmountField({
  label,
  value,
  onChange,
  step = "1",
  sliderMax,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
  /** When set, a range slider is shown under the number field (same value, same label). */
  sliderMax?: number;
}) {
  const id = useId();
  const current = parseAmount(value);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <input
        id={id}
        type="number"
        min="0"
        step={step}
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full rounded-xl border border-input bg-surface px-3.5 text-base"
      />
      {sliderMax !== undefined && (
        <input
          type="range"
          aria-label={`${label}, slider`}
          min="0"
          max={Math.max(sliderMax, current)}
          step={step}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 h-2 w-full cursor-pointer accent-primary"
        />
      )}
    </div>
  );
}

const statusCopy = {
  surplus: { label: "Left over", box: "bg-primary-soft", ink: "text-primary" },
  exact: { label: "Exactly covered", box: "bg-accent", ink: "text-accent-foreground" },
  shortfall: { label: "Shortfall", box: "bg-notice", ink: "text-notice-foreground" },
} as const;

/** Where the money goes, as one stacked bar. Decorative summary of the numbers shown in text. */
function MoneyBar({ available, obligations, purchase }: { available: number; obligations: number; purchase: number }) {
  const total = Math.max(available, obligations + purchase, 1);
  const pct = (n: number) => `${(n / total) * 100}%`;
  const left = Math.max(0, available - obligations - purchase);
  return (
    <div aria-hidden="true" className="mt-auto flex flex-col gap-2 pt-3">
      <div className="relative flex h-4 overflow-hidden rounded-full bg-surface/70 shadow-[inset_0_1px_3px_rgb(0_0_0/0.12)]">
        <span className="h-full bg-muted-foreground/60 transition-[width] duration-500" style={{ width: pct(obligations) }} />
        <span className="h-full bg-warm transition-[width] duration-500" style={{ width: pct(purchase) }} />
        <span className="bar-fill h-full" style={{ width: pct(left) }} />
        {obligations + purchase > available && (
          <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: pct(available) }} />
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-muted-foreground/60" />Committed</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-warm" />Purchase</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary-bright" />Left over</span>
        {obligations + purchase > available && <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-foreground" />What you have</span>}
      </div>
    </div>
  );
}

function CashFlowCalculator() {
  const [available, setAvailable] = useState("500");
  const [obligations, setObligations] = useState("350");
  const [purchase, setPurchase] = useState("200");

  const a = parseAmount(available), o = parseAmount(obligations), p = parseAmount(purchase);
  const result = calculateCashFlow({ available: a, obligations: o, purchase: p });
  const style = statusCopy[result.status];
  const explanation =
    result.status === "surplus"
      ? `Under these numbers, commitments and the purchase are covered with ${formatMoney(result.remaining)} to spare.`
      : result.status === "exact"
        ? "Everything is covered, but there is no cushion for anything unexpected."
        : `Under these numbers you would be ${formatMoney(-result.remaining)} short of covering both commitments and the purchase.`;
  const whatIfs = [
    { label: "No purchase", purchase: 0 },
    { label: `Half the purchase (${formatMoney(p / 2)})`, purchase: p / 2 },
    { label: `Full purchase (${formatMoney(p)})`, purchase: p },
  ];

  return (
    <Card title="Can I afford this right now?">
      <p className="-mt-2 text-sm text-muted-foreground">
        A simple cash-flow check: what you have, minus what&apos;s committed, minus the purchase.
      </p>
      <div className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3.5">
          <AmountField label="Money available now ($)" value={available} onChange={setAvailable} sliderMax={2000} />
          <AmountField label="Already committed — rent, bills ($)" value={obligations} onChange={setObligations} sliderMax={2000} />
          <AmountField label="Purchase you're considering ($)" value={purchase} onChange={setPurchase} sliderMax={1000} />
        </div>
        <div role="status" aria-live="polite" className={`flex min-w-0 flex-[1_1_260px] flex-col gap-2 rounded-3xl p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] transition-colors duration-300 ${style.box}`}>
          <span className={`text-xs font-semibold uppercase tracking-wide ${style.ink}`}>{style.label}</span>
          <span className="text-5xl font-bold tracking-tight">{formatMoney(result.remaining)}</span>
          <span className="leading-relaxed">{explanation}</span>
          <span className="text-sm text-muted-foreground">
            {formatMoney(a)} − {formatMoney(o)} − {formatMoney(p)} = {formatMoney(result.remaining)}
          </span>
          <MoneyBar available={a} obligations={o} purchase={p} />
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <h3 className="text-sm font-semibold">What if the purchase were different?</h3>
        <ul className="grid gap-2.5 sm:grid-cols-3">
          {whatIfs.map((w) => (
            <li key={w.label} className="lift flex flex-col gap-1 rounded-2xl bg-surface/60 p-3.5">
              <span className="text-sm text-muted-foreground">{w.label}</span>
              <span className="text-lg font-bold">
                {formatMoney(calculateCashFlow({ available: a, obligations: o, purchase: w.purchase }).remaining)}
              </span>
              <span className="text-sm text-muted-foreground">left after commitments</span>
            </li>
          ))}
        </ul>
      </div>
      <Note>
        <strong className="font-semibold">Assumptions &amp; limits:</strong> uses only the numbers you enter. Doesn&apos;t know
        about income arriving later, other upcoming bills, fees, or interest. The result describes a scenario — it isn&apos;t a
        recommendation to buy or not buy.
      </Note>
    </Card>
  );
}

function LoanCalculator() {
  const [principal, setPrincipal] = useState("10000");
  const [rate, setRate] = useState("5.5");
  const [years, setYears] = useState("10");
  const loan = calculateLoanPayment(parseAmount(principal), parseAmount(rate), Math.max(1, parseAmount(years)));
  const principalShare = loan.totalPaid > 0 ? (parseAmount(principal) / loan.totalPaid) * 100 : 100;

  return (
    <Card title="Student loan payment illustration">
      <p className="-mt-2 text-sm text-muted-foreground">
        See how the amount, interest rate, and time affect a fixed monthly payment.
      </p>
      <div className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3.5">
          <AmountField label="Amount borrowed ($)" value={principal} onChange={setPrincipal} sliderMax={60000} step="500" />
          <AmountField label="Annual interest rate (%)" value={rate} onChange={setRate} step="0.1" sliderMax={15} />
          <AmountField label="Years to repay" value={years} onChange={setYears} sliderMax={30} />
        </div>
        <div role="status" aria-live="polite" className="flex min-w-0 flex-[1_1_260px] flex-col gap-3.5 rounded-3xl bg-primary-soft p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.7)]">
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">Monthly payment</span>
            <span className="text-4xl font-bold tracking-tight">{formatMoney(loan.monthlyPayment)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span
              aria-hidden="true"
              className="relative grid size-28 flex-none place-items-center rounded-full shadow-[0_10px_24px_rgb(21_128_61/0.2)]"
              style={{ background: `conic-gradient(var(--primary-bright) 0 ${principalShare}%, var(--warm) ${principalShare}% 100%)` }}
            >
              <span className="grid size-[76px] place-items-center rounded-full bg-primary-soft text-sm font-bold">{Math.round(100 - principalShare)}%</span>
            </span>
            <dl className="flex flex-col gap-2 text-sm">
              <div><dt className="flex items-center gap-1.5 text-muted-foreground"><span aria-hidden="true" className="size-2.5 rounded-full bg-primary-bright" />Amount borrowed</dt><dd className="font-bold">{formatMoney(parseAmount(principal))}</dd></div>
              <div><dt className="flex items-center gap-1.5 text-muted-foreground"><span aria-hidden="true" className="size-2.5 rounded-full bg-warm" />Of which interest</dt><dd className="font-bold">{formatMoney(Math.round(loan.totalInterest))}</dd></div>
              <div><dt className="text-muted-foreground">Total repaid</dt><dd className="font-bold">{formatMoney(Math.round(loan.totalPaid))}</dd></div>
            </dl>
          </div>
          <p className="text-xs text-muted-foreground">The ring shows how much of everything you repay is interest.</p>
        </div>
      </div>
      <Note>
        <strong className="font-semibold">Illustration only.</strong> Assumes a fixed rate and equal monthly payments. Real
        federal loans have different repayment plans, fees, and grace periods — check{" "}
        <a href="https://studentaid.gov" className="font-semibold underline">studentaid.gov</a> or talk with your financial aid office.
      </Note>
    </Card>
  );
}

export function DecisionLab() {
  return (
    <>
      <CashFlowCalculator />
      <LoanCalculator />
    </>
  );
}
