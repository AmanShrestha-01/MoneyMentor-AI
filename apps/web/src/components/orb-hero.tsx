"use client";

import { useRef } from "react";
import { brand } from "@/lib/brand";
import { allRoles } from "@/lib/roles";

// Seven glossy orbs — one per agent role — circle the assistant's name and drift with
// the pointer at different depths (a cheap parallax 3D effect). Decorative only: the
// orbs are hidden from assistive tech, and the CSS drops the motion for reduced-motion users.

const layout = [
  { left: "2%", top: "46%", size: 74, depth: 26, float: "bob" },
  { left: "13%", top: "2%", size: 56, depth: 14, float: "bob-slow" },
  { left: "31%", top: "-6%", size: 34, depth: 8, float: "bob-late" },
  { left: "70%", top: "-2%", size: 60, depth: 18, float: "bob" },
  { left: "86%", top: "36%", size: 70, depth: 24, float: "bob-slow" },
  { left: "88%", top: "82%", size: 40, depth: 12, float: "bob-late" },
  { left: "6%", top: "86%", size: 36, depth: 10, float: "bob" },
];

export function OrbHero({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || event.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--px", (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--py", (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
  }

  function onPointerLeave() {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className="relative isolate px-2 py-10 sm:py-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {allRoles.map((member, i) => {
          const spot = layout[i];
          return (
            <span
              key={member.role}
              className="parallax absolute"
              style={{ left: spot.left, top: spot.top, "--d": spot.depth } as React.CSSProperties}
            >
              <span className={`orb orb-hover ${member.orb} ${spot.float}`} style={{ width: spot.size, height: spot.size }} />
            </span>
          );
        })}
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="font-hand text-[76px] leading-[0.9] text-foreground sm:text-[104px]">{brand.assistantName}</span>
        <span className="text-base leading-snug text-muted-foreground sm:text-lg">
          {brand.tagline.split(/(?<=\.)\s+/).map((line) => (
            <span key={line} className="block">{line}</span>
          ))}
        </span>
        {children}
      </div>
    </div>
  );
}
