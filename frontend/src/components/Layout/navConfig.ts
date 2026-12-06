import type { LucideIcon } from 'lucide-react'
import {
  AlertOctagon,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  MessageSquareWarning,
  PackageCheck,
  PlusCircle,
  QrCode,
  Radar,
  ScanLine,
  Settings,
  Shirt,
  UserCog,
  Users,
  Bell,
} from 'lucide-react'
import type { PageKey, UserRole } from '../../types'

export interface NavItemConfig {
  key: PageKey
  label: string
  section: string
  icon: LucideIcon
  roles: UserRole[]
}

export interface NavSectionConfig {
  title: string
  items: NavItemConfig[]
}

export const NAV_SECTIONS: NavSectionConfig[] = [
  {
    title: 'OVERVIEW',
    items: [
      {
        key: 'dashboard',
        label: 'Dashboard',
        section: 'OVERVIEW',
        icon: LayoutDashboard,
        roles: ['student', 'staff', 'admin'],
      },
    ],
  },
  {
    title: 'STUDENT SERVICES',
    items: [
      {
        key: 'my-laundry',
        label: 'My Laundry',
        section: 'STUDENT SERVICES',
        icon: Shirt,
        roles: ['student', 'admin'],
      },
      {
        key: 'new-request',
        label: 'New Laundry Request',
        section: 'STUDENT SERVICES',
        icon: PlusCircle,
        roles: ['student', 'admin'],
      },
      {
        key: 'track-clothes',
        label: 'Track My Clothes',
        section: 'STUDENT SERVICES',
        icon: Radar,
        roles: ['student', 'staff', 'admin'],
      },
      {
        key: 'pickup-delivery',
        label: 'Pickup & Delivery',
        section: 'STUDENT SERVICES',
        icon: PackageCheck,
        roles: ['student', 'staff', 'admin'],
      },
      {
        key: 'laundry-history',
        label: 'Laundry History',
        section: 'STUDENT SERVICES',
        icon: History,
        roles: ['student', 'staff', 'admin'],
      },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      {
        key: 'batches',
        label: 'Laundry Batches',
        section: 'OPERATIONS',
        icon: Layers,
        roles: ['staff', 'admin'],
      },
      {
        key: 'inventory',
        label: 'Clothes Inventory',
        section: 'OPERATIONS',
        icon: ClipboardList,
        roles: ['staff', 'admin'],
      },
      {
        key: 'tag-verification',
        label: 'Tag Verification',
        section: 'OPERATIONS',
        icon: ScanLine,
        roles: ['staff', 'admin'],
      },
      {
        key: 'staff-management',
        label: 'Staff Management',
        section: 'OPERATIONS',
        icon: Users,
        roles: ['staff', 'admin'],
      },
      {
        key: 'schedule-management',
        label: 'Schedule Management',
        section: 'OPERATIONS',
        icon: CalendarClock,
        roles: ['student', 'staff', 'admin'],
      },
    ],
  },
  {
    title: 'ACCOUNTABILITY',
    items: [
      {
        key: 'report-issue',
        label: 'Report an Issue',
        section: 'ACCOUNTABILITY',
        icon: AlertOctagon,
        roles: ['student', 'admin'],
      },
      {
        key: 'dispute-center',
        label: 'Dispute Center',
        section: 'ACCOUNTABILITY',
        icon: MessageSquareWarning,
        roles: ['student', 'staff', 'admin'],
      },
      {
        key: 'resolution-history',
        label: 'Resolution History',
        section: 'ACCOUNTABILITY',
        icon: CheckCircle2,
        roles: ['student', 'staff', 'admin'],
      },
    ],
  },
  {
    title: 'ANALYTICS',
    items: [
      {
        key: 'analytics',
        label: 'Analytics Dashboard',
        section: 'ANALYTICS',
        icon: BarChart3,
        roles: ['staff', 'admin'],
      },
      {
        key: 'reports',
        label: 'Reports',
        section: 'ANALYTICS',
        icon: FileSpreadsheet,
        roles: ['staff', 'admin'],
      },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      {
        key: 'notifications',
        label: 'Notifications',
        section: 'SYSTEM',
        icon: Bell,
        roles: ['student', 'staff', 'admin'],
      },
      {
        key: 'user-management',
        label: 'User Management',
        section: 'SYSTEM',
        icon: UserCog,
        roles: ['admin'],
      },
      {
        key: 'settings',
        label: 'Settings',
        section: 'SYSTEM',
        icon: Settings,
        roles: ['student', 'staff', 'admin'],
      },
      {
        key: 'help-support',
        label: 'Help & Support',
        section: 'SYSTEM',
        icon: HelpCircle,
        roles: ['student', 'staff', 'admin'],
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_SECTIONS.flatMap((s) => s.items)
export const QR_ICON = QrCode
