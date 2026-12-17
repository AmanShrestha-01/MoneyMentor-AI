import { BookIcon, CalculatorIcon, HeartIcon, ResourcesIcon, RouteIcon, ShieldIcon, UserIcon } from "@/components/icons";
import type { RoleIconKey } from "@/lib/roles";

const glyphs = {
  route: RouteIcon,
  user: UserIcon,
  book: BookIcon,
  calculator: CalculatorIcon,
  heart: HeartIcon,
  map: ResourcesIcon,
  shield: ShieldIcon,
} satisfies Record<RoleIconKey, unknown>;

// Decorative: the role's name is always shown as text next to it.
export function RoleIcon({ icon, className }: { icon: RoleIconKey; className?: string }) {
  const Glyph = glyphs[icon];
  return <Glyph className={className} />;
}
