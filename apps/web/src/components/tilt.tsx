"use client";

import { useRef } from "react";

// 3D hover tilt. The pointer position becomes CSS custom properties (--rx/--ry for the
// rotation, --mx/--my for the glare); the actual styling lives in `.tilt` in globals.css.
// Writing to the element's style directly avoids a React re-render on every pointer move.
// Pure decoration: with prefers-reduced-motion the CSS ignores these values.

export function Tilt({
  children,
  className = "",
  max = 8,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** Largest rotation in degrees. */
  max?: number;
  as?: "div" | "li" | "section" | "article";
}) {
  const ref = useRef<HTMLElement | null>(null);

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width; // 0..1
    const y = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.dataset.active = "true";
  }

  function onPointerLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.dataset.active = "false";
  }

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`tilt ${className}`}
    >
      {children}
    </Tag>
  );
}
