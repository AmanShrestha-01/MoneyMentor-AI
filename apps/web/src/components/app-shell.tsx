import Link from "next/link";
import { Dock, ProfileButton } from "@/components/nav-links";
import { brand } from "@/lib/brand";

function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-full pr-2">
      <span aria-hidden="true" className="orb orb-green size-9 transition-transform duration-300 group-hover:rotate-[20deg] group-hover:scale-110" />
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-bold tracking-tight">{brand.productName}</span>
        <span className="mt-1 hidden text-[11px] text-muted-foreground lg:block">{brand.tagline}</span>
      </span>
    </Link>
  );
}

// Glass layout: soft ambient light behind everything, a slim top bar, a floating dock,
// and one centered content column. The dock is fixed (bottom on phones, top-center on
// wider screens), so the main column and footer leave room for it on phones.
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <div aria-hidden="true" className="ambient">
        <span />
        <span />
        <span />
        <span />
      </div>

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to main content
      </a>

      <header className="relative z-30 mx-auto flex h-[76px] w-full max-w-6xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
        <Logo />
        <ProfileButton />
      </header>
      <Dock />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-8 sm:px-6 md:pb-16 lg:pt-10">
        {children}
      </main>

      <footer className="mx-auto mb-28 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6 md:mb-8">
        <p className="glass max-w-xl rounded-2xl px-4 py-3 leading-relaxed">
          <strong className="font-semibold text-foreground">Research prototype.</strong> Fictional data.{" "}
          {brand.assistantName}&apos;s AI is not connected yet. Not financial advice.
        </p>
        <nav aria-label="Research" className="flex flex-wrap gap-2">
          <Link href="/project" className="glass lift rounded-full px-4 py-2 font-semibold text-foreground">
            About this project
          </Link>
          <Link href="/how-it-works" className="glass lift rounded-full px-4 py-2 font-semibold text-foreground">
            How {brand.assistantName} works
          </Link>
        </nav>
      </footer>
    </div>
  );
}
