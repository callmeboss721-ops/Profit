import {
  LayoutDashboard,
  Landmark,
  ReceiptText,
  Shapes,
  CalendarClock,
  Target,
  Gem,
  ChartNoAxesCombined,
  Settings,
} from 'lucide-react';
import { usePathname } from './router';

/** The nine finance-management pages served as real URLs. */
export const APP_ROUTES = [
  {
    slug: 'summary',
    label: 'แดชบอร์ดสรุป',
    short: 'สรุป',
    description: 'ยอดเงินคงเหลือและแนวโน้มการเงิน',
    icon: LayoutDashboard,
    tone: 'gold',
  },
  {
    slug: 'transactions',
    label: 'รายการธุรกรรม',
    short: 'รายการ',
    description: 'ค้นหาและกรองรายรับรายจ่ายย้อนหลัง',
    icon: ReceiptText,
    tone: 'cyan',
  },
  {
    slug: 'categories',
    label: 'จัดการหมวดหมู่',
    short: 'หมวดหมู่',
    description: 'แก้ไขชื่อ ไอคอน และสีของแต่ละหมวด',
    icon: Shapes,
    tone: 'violet',
  },
  {
    slug: 'goals',
    label: 'เป้าหมายการออม',
    short: 'เป้าหมาย',
    description: 'ตั้งเป้าหมายและติดตามเงินออมแต่ละก้อน',
    icon: Target,
    tone: 'gold',
  },
  {
    slug: 'accounts-manager',
    label: 'สมุดบัญชีธนาคาร',
    short: 'บัญชี',
    description: 'บัญชีธนาคารและกระเป๋าเงินดิจิทัลทั้งหมด',
    icon: Landmark,
    tone: 'cobalt',
  },
  {
    slug: 'recurring-transactions',
    label: 'ปฏิทินกิจวัตร',
    short: 'รายการประจำ',
    description: 'รายการจ่ายประจำและกระแสเงินสดล่วงหน้า',
    icon: CalendarClock,
    tone: 'emerald',
  },
  {
    slug: 'assets-portfolio',
    label: 'คลังสินทรัพย์',
    short: 'สินทรัพย์',
    description: 'หุ้น คริปโต และสินทรัพย์ลงทุนทั้งหมด',
    icon: Gem,
    tone: 'violet',
  },
  {
    slug: 'analytics-reports',
    label: 'รายงานวิเคราะห์',
    short: 'วิเคราะห์',
    description: 'การใช้จ่ายตามหมวดหมู่และช่วงเวลา',
    icon: ChartNoAxesCombined,
    tone: 'cyan',
  },
  {
    slug: 'settings',
    label: 'การตั้งค่าบัญชี',
    short: 'ตั้งค่า',
    description: 'สกุลเงินเริ่มต้น ธีม และข้อมูลส่วนตัว',
    icon: Settings,
    tone: 'slate',
  },
];

const ROUTE_BY_SLUG = new Map(APP_ROUTES.map((r) => [r.slug, r]));

/** Matches the page slug at the end of the path so sub-path hosting keeps working. */
export function matchAppRoute(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  if (!clean || clean === '/') return null;
  const last = clean.split('/').filter(Boolean).pop();
  return ROUTE_BY_SLUG.get(last) || null;
}

function detectBase() {
  if (typeof window === 'undefined') return '';
  const clean = window.location.pathname.replace(/\/+$/, '');
  const route = matchAppRoute(clean);
  if (route) return clean.slice(0, clean.length - route.slug.length - 1);
  return clean === '/index.html' ? '' : '';
}

const APP_BASE = detectBase();

export function appHref(slug = '') {
  const path = `${APP_BASE}/${slug || ''}`.replace(/\/+$/, '');
  return path || '/';
}

export function useAppRoute() {
  return matchAppRoute(usePathname());
}
