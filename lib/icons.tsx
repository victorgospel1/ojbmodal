import {
  Circle,
  Crown,
  Gem,
  Glasses,
  Link2,
  ShoppingBag,
  Sparkles,
  Tag,
  Watch,
  Heart,
  Shirt,
  Gift,
  Layers,
  LayoutGrid,
  Package,
  Palette,
  Ruler,
  Scissors,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  gem: Gem,
  sparkles: Sparkles,
  link: Link2,
  circle: Circle,
  watch: Watch,
  bag: ShoppingBag,
  tag: Tag,
  glasses: Glasses,
  crown: Crown,
  heart: Heart,
  shirt: Shirt,
  gift: Gift,
  layers: Layers,
  package: Package,
  palette: Palette,
  ruler: Ruler,
  scissors: Scissors,
  grid: LayoutGrid,
};

export const ICON_KEYS = Object.keys(CATEGORY_ICONS).filter((k) => k !== "grid");

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name]) || Package;
  return <Icon className={className} aria-hidden />;
}
