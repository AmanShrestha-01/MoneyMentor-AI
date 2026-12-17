import type { Metadata } from "next";
import { LearnIcon } from "@/components/icons";
import { Lesson } from "@/components/lesson";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "My Learning" };

export default function LearningPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My Learning" orb="orb-violet" icon={<LearnIcon className="size-7" />}>
        Five-minute lessons. Take them in any order.
      </PageHeader>
      <Lesson />
    </div>
  );
}
