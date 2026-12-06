import type {
  AnalyticsData,
  Complaint,
  DemoAccount,
  LaundryBatch,
  LaundryItem,
  LaundryRequest,
  NotificationItem,
  PickupRecord,
  ScheduleSlot,
  StaffMember,
  User,
} from '../types'

const RAW_BASE = import.meta.env.VITE_API_BASE_URL || '/api'
export const API_BASE = RAW_BASE.replace(/\/+$/, '')
export const UPLOAD_BASE = API_BASE.endsWith('/api')
  ? API_BASE.slice(0, -4)
  : ''

const TOKEN_STORAGE_KEY = 'laundryx_auth_token'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(options.headers || {})

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const errJson = await res.json()
      if (typeof errJson.detail === 'string') {
        detail = errJson.detail
      } else if (Array.isArray(errJson.detail) && errJson.detail.length > 0) {
        detail = errJson.detail.map((e: { msg?: string }) => e.msg).join(', ')
      }
    } catch {
      // Fallback to status text
    }
    throw new ApiError(detail, res.status)
  }

  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('text/csv')) {
    return (await res.text()) as unknown as T
  }
  return (await res.json()) as T
}

export const api = {
  health: () => request<{ status: string; app: string; demo_mode: boolean }>('/health'),

  // Auth
  demoAccounts: () =>
    request<{ academic_notice: string; accounts: DemoAccount[] }>('/auth/demo-accounts'),

  login: (email: string, password: string) =>
    request<{ token: string; user: User; auth_notice: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string
    email: string
    password: string
    role: 'student' | 'staff' | 'admin'
    phone: string
    registration_no: string
    hostel_block: string
    room_number: string
    preferred_slot: string
  }) =>
    request<{ token: string; user: User; auth_notice: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => request<User>('/auth/me'),

  updateProfile: (payload: Partial<User>) =>
    request<User>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (current_password: string, new_password: string) =>
    request<{ message: string }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ current_password, new_password }),
    }),

  // Laundry Requests
  listRequests: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<{ requests: LaundryRequest[]; stages: string[] }>(`/requests${qs}`)
  },

  getRequest: (id: string) => request<LaundryRequest>(`/requests/${id}`),

  createRequest: (payload: {
    student_name: string
    student_id: string
    hostel_block: string
    room_number: string
    contact_number: string
    laundry_category: string
    clothes_count: number
    special_instructions: string
    collection_date: string
    preferred_slot: string
    slot_id?: string | null
    items?: Array<{ item_name: string; clothing_category: string; quantity: number }>
  }) =>
    request<LaundryRequest>('/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateRequest: (id: string, payload: Record<string, unknown>) =>
    request<LaundryRequest>(`/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteRequest: (id: string) =>
    request<{ message: string }>(`/requests/${id}`, { method: 'DELETE' }),

  updateRequestStage: (
    id: string,
    payload: {
      stage: string
      note?: string
      is_delayed?: boolean
      delay_reason?: string
      verified_count?: number
    }
  ) =>
    request<LaundryRequest>(`/requests/${id}/stage`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  flagRequestIssue: (
    id: string,
    payload: {
      issue_type: 'missing' | 'damaged'
      item_id?: string
      description: string
      affected_count: number
    }
  ) =>
    request<{ request: LaundryRequest; complaint_id: string }>(
      `/requests/${id}/flag-issue`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  // Batches
  listBatches: () => request<{ batches: LaundryBatch[] }>('/batches'),

  createBatch: (payload: {
    batch_name: string
    hostel_block: string
    machine_no: string
    assigned_staff_id?: string | null
    capacity_limit: number
    estimated_completion: string
    request_ids?: string[]
  }) =>
    request<LaundryBatch>('/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assignToBatch: (batchId: string, request_ids: string[]) =>
    request<LaundryBatch>(`/batches/${batchId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ request_ids }),
    }),

  updateBatchStage: (
    batchId: string,
    payload: { stage: string; note?: string; is_delayed?: boolean; delay_reason?: string }
  ) =>
    request<LaundryBatch>(`/batches/${batchId}/stage`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Inventory & Items
  listItems: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<{ items: LaundryItem[] }>(`/items${qs}`)
  },

  scanTag: (tagCode: string) =>
    request<LaundryItem>(`/items/scan/${encodeURIComponent(tagCode)}`),

  verifyItem: (
    itemId: string,
    payload: {
      verified_quantity: number
      verification_status: 'Pending' | 'Verified' | 'Missing' | 'Damaged'
      condition_notes: string
    }
  ) =>
    request<LaundryItem>(`/items/${itemId}/verify`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Complaints
  listComplaints: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<{
      complaints: Complaint[]
      categories: string[]
      statuses: string[]
    }>(`/complaints${qs}`)
  },

  createComplaint: (formData: FormData) =>
    request<Complaint>('/complaints', {
      method: 'POST',
      body: formData,
    }),

  updateComplaint: (
    id: string,
    payload: {
      status?: Complaint['status']
      investigation_notes?: string
      resolution_details?: string
      assigned_staff_id?: string
      note?: string
    }
  ) =>
    request<Complaint>(`/complaints/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Pickups
  listPickups: () => request<{ pickups: PickupRecord[] }>('/pickups'),

  studentConfirmPickup: (requestId: string) =>
    request<PickupRecord>(`/pickups/${requestId}/student-confirm`, {
      method: 'POST',
    }),

  staffVerifyPickup: (
    requestId: string,
    payload: { pickup_code: string; handover_notes?: string }
  ) =>
    request<PickupRecord>(`/pickups/${requestId}/staff-verify`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Schedules
  listSchedules: () =>
    request<{ slots: ScheduleSlot[]; recommended_alternatives: ScheduleSlot[] }>(
      '/schedules'
    ),

  suggestSlots: (preferredSlotId?: string) => {
    const qs = preferredSlotId
      ? `?preferred_slot_id=${encodeURIComponent(preferredSlotId)}`
      : ''
    return request<{ warning: string | null; alternatives: ScheduleSlot[] }>(
      `/schedules/suggestions${qs}`
    )
  },

  updateScheduleSlot: (
    slotId: string,
    payload: Partial<{
      max_capacity: number
      estimated_turnaround_hours: number
      is_peak: boolean
      status: ScheduleSlot['status']
    }>
  ) =>
    request<ScheduleSlot>(`/schedules/${slotId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Analytics & CSV
  getAnalytics: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<AnalyticsData>(`/analytics${qs}`)
  },

  exportCsv: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<string>(`/analytics/export${qs}`)
  },

  // Notifications
  listNotifications: () =>
    request<{ notifications: NotificationItem[]; unread_count: number }>(
      '/notifications'
    ),

  markNotificationRead: (id: string) =>
    request<NotificationItem>(`/notifications/${id}/read`, { method: 'PUT' }),

  markAllNotificationsRead: () =>
    request<{ message: string }>('/notifications/read-all', { method: 'PUT' }),

  // Users & Staff
  listUsers: () => request<{ users: User[] }>('/users'),
  listStaff: () => request<{ staff: StaffMember[] }>('/users/staff'),
  adminUpdateUser: (userId: string, payload: Record<string, unknown>) =>
    request<User>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Demo
  resetDemo: () =>
    request<{ message: string }>('/demo/reset', { method: 'POST' }),
}
