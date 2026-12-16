import type { Metadata } from "next";
import { CrewBoard } from "@/components/crew-board";
import { CrewIcon } from "@/components/icons";
import { Note, PageHeader } from "@/components/ui";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "The crew" };

export default function CrewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Meet the crew" icon={<CrewIcon className="size-7" />}>
        You talk to {brand.assistantName}. Behind {brand.assistantName}, seven specialists each do one job — and none of
        them can move money, apply for anything, or decide for you.
      </PageHeader>
      <CrewBoard />
      <Note>
        Crew names are friendly labels for the seven agent roles in the backend. The code uses functional names (shown
        on each card), so behavior, logs, and tests never depend on the nicknames.
      </Note>
    </div>
  );
}
