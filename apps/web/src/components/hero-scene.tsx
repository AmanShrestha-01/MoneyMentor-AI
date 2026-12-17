"use client";

import { useRef } from "react";

// A small 3D stage: layers move with the pointer at different depths (parallax), on top
// of their own idle animations. Decorative; motion stops under prefers-reduced-motion.

export function HeroScene({
  children,
  layers,
  className = "",
}: {
  children: React.ReactNode;
  /** Absolutely placed decorative layers and how far each one moves (px at the edge). */
  layers: { node: React.ReactNode; style: React.CSSProperties; depth: number }[];
  className?: string;
}) {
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
    <div ref={ref} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className={`relative isolate ${className}`}>
      {layers.map((layer, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="parallax pointer-events-none absolute"
          style={{ ...layer.style, "--d": layer.depth } as React.CSSProperties}
        >
          {layer.node}
        </span>
      ))}
      <div className="parallax relative" style={{ "--d": 8 } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}
