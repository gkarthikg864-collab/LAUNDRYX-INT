export type UserRole = 'student' | 'staff' | 'admin'
export type ThemeMode = 'dark' | 'light' | 'system'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  phone: string
  avatar_initials: string
  theme_preference: ThemeMode
  notify_email: boolean
  notify_stage: boolean
  notify_pickup: boolean
  notify_dispute: boolean
  is_active: boolean
  is_demo: boolean
  created_at: string
  registration_no?: string | null
  hostel_block?: string | null
  room_number?: string | null
  preferred_slot?: string | null
  laundry_plan?: string | null
  employee_code?: string | null
  assigned_zone?: string | null
  shift?: string | null
  designation?: string | null
  is_on_duty?: boolean | null
}

export interface DemoAccount {
  role: UserRole
  label: string
  email: string
  password_hint: string
  registration_no?: string
  employee_code?: string
}

export interface StatusHistoryEntry {
  id: number
  request_id: string
  stage: string
  note: string
  updated_by: string
  updated_by_role: string
  is_delayed: boolean
  created_at: string
}

export interface ItemHistoryEntry {
  timestamp: string
  event: string
  actor: string
}

export interface LaundryItem {
  id: string
  request_id: string
  student_user_id: string
  student_name: string
  batch_id: string | null
  item_name: string
  clothing_category: string
  quantity: number
  verified_quantity: number
  verification_status: 'Pending' | 'Verified' | 'Missing' | 'Damaged'
  tag_code: string
  condition_notes: string
  item_history: ItemHistoryEntry[]
  updated_at: string
}

export interface PickupRecord {
  id: string
  request_id: string
  student_user_id: string
  student_name: string
  hostel_block: string
  room_number: string
  pickup_code: string
  pickup_schedule: string
  student_confirmed: boolean
  staff_verified: boolean
  verified_by: string
  handover_notes: string
  collected_at: string
  updated_at: string
  clothes_count?: number
  laundry_category?: string
  current_stage?: string
  batch_id?: string | null
  qr_token?: string
}

export interface LaundryRequest {
  id: string
  student_user_id: string
  student_name: string
  student_id: string
  hostel_block: string
  room_number: string
  contact_number: string
  laundry_category: string
  clothes_count: number
  verified_count: number | null
  special_instructions: string
  collection_date: string
  preferred_slot: string
  slot_id: string | null
  batch_id: string | null
  current_stage: string
  stage_index: number
  estimated_turnaround: string
  is_delayed: boolean
  delay_reason: string
  has_missing_items: boolean
  has_damaged_items: boolean
  pickup_code: string
  qr_token: string
  is_demo: boolean
  created_at: string
  updated_at: string
  status_history: StatusHistoryEntry[]
  items: LaundryItem[]
  pickup_record: PickupRecord | null
  capacity_warning?: string
}

export interface BatchRequestSummary {
  id: string
  student_name: string
  hostel_block: string
  room_number: string
  clothes_count: number
  current_stage: string
  is_delayed: boolean
}

export interface LaundryBatch {
  id: string
  batch_name: string
  hostel_block: string
  machine_no: string
  assigned_staff_id: string | null
  assigned_staff_name: string
  stage: string
  capacity_limit: number
  total_requests: number
  total_clothes: number
  is_delayed: boolean
  delay_reason: string
  estimated_completion: string
  created_at: string
  updated_at: string
  requests: BatchRequestSummary[]
}

export interface DisputeHistoryEntry {
  timestamp: string
  action: string
  actor: string
  note: string
}

export interface Complaint {
  id: string
  request_id: string
  student_user_id: string
  student_name: string
  category: string
  description: string
  affected_item_count: number
  evidence_image_url: string
  status: 'Open' | 'Under Investigation' | 'Action Taken' | 'Resolved' | 'Closed'
  assigned_staff_id: string
  investigation_notes: string
  resolution_details: string
  dispute_history: DisputeHistoryEntry[]
  created_at: string
  updated_at: string
  resolved_at: string
  hostel_block?: string
  room_number?: string
  request_stage?: string
  batch_id?: string | null
}

export interface ScheduleSlot {
  id: string
  day_of_week: string
  day_index: number
  slot_label: string
  hostel_block: string
  max_capacity: number
  booked_count: number
  remaining_capacity: number
  utilization_pct: number
  estimated_turnaround_hours: number
  is_peak: boolean
  status: 'Available' | 'Filling Fast' | 'Full' | 'Paused'
}

export interface NotificationItem {
  id: string
  user_id: string | null
  target_role: string
  title: string
  message: string
  category: 'request' | 'stage' | 'delay' | 'pickup' | 'complaint' | 'system'
  related_id: string
  is_read: boolean
  created_at: string
}

export interface StaffMember {
  user_id: string
  staff_id: string
  name: string
  email: string
  phone: string
  role: UserRole
  avatar_initials: string
  employee_code: string
  assigned_zone: string
  shift: string
  designation: string
  is_active: boolean
  is_on_duty: boolean
  active_batches: number
  handled_complaints: number
}

export interface AnalyticsData {
  summary: {
    total_requests: number
    completed_requests: number
    ready_requests: number
    processing_requests: number
    delayed_requests: number
    avg_turnaround_hours: number
    open_complaints: number
    resolved_complaints: number
    total_complaints: number
    overall_capacity_pct: number
    total_clothes_processed: number
  }
  daily_requests: Array<{ date: string; requests: number; clothes: number; delayed: number }>
  weekly_volume: Array<{ day: string; requests: number; clothes: number; peak: boolean }>
  completed_vs_pending: Array<{ name: string; value: number; color: string }>
  turnaround_by_category: Array<{ category: string; avg_hours: number; sla_target: number }>
  delayed_batches: Array<{
    batch_id: string
    batch_name: string
    hostel_block: string
    total_clothes: number
    capacity_limit: number
    utilization_pct: number
    is_delayed: boolean
    stage: string
  }>
  complaint_categories: Array<{ category: string; count: number }>
  complaint_resolution: Array<{ status: string; count: number }>
  capacity_utilization: Array<{
    slot: string
    day: string
    booked: number
    capacity: number
    utilization_pct: number
    is_peak: boolean
  }>
}

export type PageKey =
  | 'dashboard'
  | 'my-laundry'
  | 'new-request'
  | 'track-clothes'
  | 'pickup-delivery'
  | 'laundry-history'
  | 'batches'
  | 'inventory'
  | 'tag-verification'
  | 'staff-management'
  | 'schedule-management'
  | 'report-issue'
  | 'dispute-center'
  | 'resolution-history'
  | 'analytics'
  | 'reports'
  | 'notifications'
  | 'user-management'
  | 'settings'
  | 'help-support'

export const LAUNDRY_STAGES = [
  'Request Submitted',
  'Clothes Collected',
  'Tagging and Verification',
  'Washing',
  'Drying',
  'Quality Inspection',
  'Ready for Pickup',
  'Successfully Collected',
] as const
