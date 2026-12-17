import type { Metadata } from "next";
import { ShieldIcon } from "@/components/icons";
import { PrivacySettings } from "@/components/privacy-settings";
import { PageHeader } from "@/components/ui";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Profile & Privacy" };

export default function PrivacyPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profile & Privacy" orb="orb-indigo" icon={<ShieldIcon className="size-7" />}>
        You choose what {brand.assistantName} can use. Change it anytime.
      </PageHeader>
      <PrivacySettings />
    </div>
  );
}
