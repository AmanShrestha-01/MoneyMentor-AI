import type { Metadata } from "next";
import { CalculatorIcon } from "@/components/icons";
import { DecisionLab } from "@/components/decision-lab";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Decision Lab" };

export default function DecisionLabPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Decision Lab" orb="orb-amber" icon={<CalculatorIcon className="size-7" />}>
        Try the numbers before you spend. Nothing is saved or connected to a bank.
      </PageHeader>
      <DecisionLab />
    </div>
  );
}
