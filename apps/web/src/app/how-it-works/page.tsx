import type { Metadata } from "next";
import { RouteIcon } from "@/components/icons";
import { PipelineDemo } from "@/components/pipeline-demo";
import { Note, PageHeader } from "@/components/ui";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: `How ${brand.assistantName} works` };

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`How ${brand.assistantName} works`} orb="orb-teal" icon={<RouteIcon className="size-7" />}>
        Follow one student question through the system, step by step. The AI proposes; the backend decides; tested
        code does the math.
      </PageHeader>
      <Note tone="notice">
        <strong className="font-semibold">Design preview.</strong> This shows the planned system for Sprints 1–3. None
        of these steps call a real AI yet, and the data shown is illustrative.
      </Note>
      <PipelineDemo />
    </div>
  );
}
