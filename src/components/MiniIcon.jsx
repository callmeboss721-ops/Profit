import {
  Plus,
  Minus,
  ScanLine,
  ArrowLeftRight,
  Wallet,
  Sparkles,
  Volume2,
  Check,
  ChevronRight,
  Settings2,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  Target,
  Trophy,
  Bot,
  Mic,
  ShieldCheck,
  ReceiptText,
  ArrowUpRight,
  ArrowDownLeft,
  Landmark,
  Coins,
  Gauge,
  Bell,
  X,
  House,
  PiggyBank,
  ChartPie,
  AudioLines,
  CircleCheck,
  Banknote,
  CreditCard,
  RefreshCw,
  Globe,
  Lock,
  ChartColumn,
} from 'lucide-react';

const ICONS = {
  plus: Plus,
  minus: Minus,
  scan: ScanLine,
  transfer: ArrowLeftRight,
  wallet: Wallet,
  sparkles: Sparkles,
  volume: Volume2,
  voice: AudioLines,
  check: Check,
  checkCircle: CircleCheck,
  chevronRight: ChevronRight,
  settings: Settings2,
  eye: Eye,
  eyeOff: EyeOff,
  income: TrendingUp,
  expense: TrendingDown,
  upRight: ArrowUpRight,
  downLeft: ArrowDownLeft,
  target: Target,
  trophy: Trophy,
  bot: Bot,
  mic: Mic,
  shield: ShieldCheck,
  receipt: ReceiptText,
  bank: Landmark,
  coins: Coins,
  gauge: Gauge,
  bell: Bell,
  close: X,
  home: House,
  piggy: PiggyBank,
  pie: ChartPie,
  cash: Banknote,
  card: CreditCard,
  exchange: RefreshCw,
  globe: Globe,
  lock: Lock,
  chart: ChartColumn,
};

/** Crisp 24px-grid mini icons rendered in `currentColor`. */
export default function MiniIcon({ name, size = 20, strokeWidth = 2, tile = false, tone = '', className = '', ...rest }) {
  const Glyph = ICONS[name] || Sparkles;
  const glyph = (
    <Glyph
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={tile ? '' : className}
      {...rest}
    />
  );
  if (!tile) return glyph;
  return (
    <span className={`v18-mini-tile ${tone ? `v18-mini-tile--${tone}` : ''} ${className}`}>{glyph}</span>
  );
}
