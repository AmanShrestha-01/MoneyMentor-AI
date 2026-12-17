// Icons come from lucide-react (D-026). They are decorative (aria-hidden); the control
// that holds an icon must carry its own accessible name. Names are ours, so a page never
// depends on the library's naming.
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bus,
  Calculator,
  ChartLine,
  Check,
  Coins,
  Compass,
  DollarSign,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  House,
  LifeBuoy,
  Lock,
  type LucideIcon,
  MapPin,
  MessageCircle,
  PiggyBank,
  Receipt,
  Route,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  UserRound,
  Workflow,
  Utensils,
  Wallet,
} from "lucide-react";

type IconProps = { className?: string };

function icon(Glyph: LucideIcon) {
  return function Icon({ className = "size-[22px]" }: IconProps) {
    return <Glyph aria-hidden="true" focusable="false" strokeWidth={1.9} className={className} />;
  };
}

export const HomeIcon = icon(House);
export const LearnIcon = icon(GraduationCap);
export const ChatIcon = icon(MessageCircle);
export const CalculatorIcon = icon(Calculator);
export const ResourcesIcon = icon(MapPin);
export const RolesIcon = icon(Workflow);
export const UserIcon = icon(UserRound);
export const ShieldIcon = icon(ShieldCheck);
export const ArrowIcon = icon(ArrowRight);
export const ArrowUpIcon = icon(ArrowUpRight);
export const ArrowDownIcon = icon(ArrowDownRight);
export const SparkIcon = icon(Sparkles);
export const CompassIcon = icon(Compass);
export const BookIcon = icon(BookOpen);
export const HeartIcon = icon(HeartHandshake);
export const ChartIcon = icon(ChartLine);
export const BellIcon = icon(Bell);
export const LockIcon = icon(Lock);
export const FlaskIcon = icon(FlaskConical);
export const RouteIcon = icon(Route);
export const TickIcon = icon(Check);
export const WalletIcon = icon(Wallet);
export const PiggyIcon = icon(PiggyBank);
export const ReceiptIcon = icon(Receipt);
export const CoinsIcon = icon(Coins);
export const DollarIcon = icon(DollarSign);
export const TargetIcon = icon(Target);
export const HelpIcon = icon(LifeBuoy);
export const RentIcon = icon(House);
export const FoodIcon = icon(Utensils);
export const BusIcon = icon(Bus);
export const PhoneIcon = icon(Smartphone);
export const FunIcon = icon(Gamepad2);
