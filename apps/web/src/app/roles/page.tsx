import type { Metadata } from "next";
import { RolesIcon } from "@/components/icons";
import { RolesBoard } from "@/components/roles-board";
import { Note, PageHeader } from "@/components/ui";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Roles" icon={<RolesIcon className="size-7" />}>
        You talk to {brand.assistantName}. Behind {brand.assistantName}, seven roles each do one job. None of them can move
        money, apply for anything, or decide for you.
      </PageHeader>
      <RolesBoard />
      <Note>
        These are the role names the backend uses (the code value is on each card), so what you see here matches what the
        system logs and tests.
      </Note>
    </div>
  );
}
