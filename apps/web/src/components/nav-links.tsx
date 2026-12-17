"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalculatorIcon, ChatIcon, RolesIcon, HomeIcon, LearnIcon, ResourcesIcon, UserIcon } from "@/components/icons";
import { brand } from "@/lib/brand";

const dockNav = [
  { label: "Home", href: "/", Icon: HomeIcon },
  { label: "Learn", href: "/learning", Icon: LearnIcon },
  { label: `Ask ${brand.assistantName}`, href: "/chat", Icon: ChatIcon },
  { label: "Decision Lab", href: "/decision-lab", Icon: CalculatorIcon },
  { label: "Resources", href: "/resources", Icon: ResourcesIcon },
  { label: "Roles", href: "/roles", Icon: RolesIcon },
];

/**
 * Floating dark "dock", always in view: at the bottom on phones, top-center from `md` up.
 * Icons only, with labels kept for screen readers; from `lg` up the active item shows its label.
 */
export function Dock() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="glass-dark fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full p-1.5 md:bottom-auto md:top-4"
    >
      <ul className="flex items-center gap-1">
        {dockNav.map(({ label, href, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                title={label}
                className={`group flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-white ${
                  active ? "bg-primary shadow-[0_6px_18px_rgb(22_163_74/0.45)]" : "hover:bg-white/12"
                }`}
              >
                <Icon className="size-[21px] flex-none" />
                <span className={active ? "sr-only lg:not-sr-only lg:pr-1" : "sr-only"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function ProfileButton() {
  const pathname = usePathname();
  const active = pathname === "/privacy";
  return (
    <Link
      href="/privacy"
      aria-label="Profile and privacy"
      aria-current={active ? "page" : undefined}
      title="Profile & privacy"
      className={`glass lift grid size-11 place-items-center rounded-full ${active ? "text-primary ring-2 ring-primary" : "text-foreground"}`}
    >
      <UserIcon className="size-5" />
    </Link>
  );
}
