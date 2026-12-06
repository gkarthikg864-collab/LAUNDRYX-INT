import { useCallback, useEffect, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { api } from './api/client'
import { LoadingScreen } from './components/LoadingScreen'
import { GlassCard } from './components/common/GlassCard'
import { ToastProvider, useToast } from './components/common/Toast'
import { AppShell } from './components/Layout/AppShell'
import { ALL_NAV_ITEMS } from './components/Layout/navConfig'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DemoProvider } from './context/DemoContext'
import { ThemeProvider } from './context/ThemeContext'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { AuthPage } from './pages/AuthPage'
import { BatchesPage } from './pages/BatchesPage'
import { DashboardPage } from './pages/DashboardPage'
import { DisputeCenterPage } from './pages/DisputeCenterPage'
import { HelpSupportPage } from './pages/HelpSupportPage'
import { InventoryPage } from './pages/InventoryPage'
import { LaundryHistoryPage } from './pages/LaundryHistoryPage'
import { MyLaundryPage } from './pages/MyLaundryPage'
import { NewRequestPage } from './pages/NewRequestPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { PickupDeliveryPage } from './pages/PickupDeliveryPage'
import { ReportIssuePage } from './pages/ReportIssuePage'
import { ReportsPage } from './pages/ReportsPage'
import { ResolutionHistoryPage } from './pages/ResolutionHistoryPage'
import { SchedulePage } from './pages/SchedulePage'
import { SettingsPage } from './pages/SettingsPage'
import { StaffManagementPage } from './pages/StaffManagementPage'
import { TagVerificationPage } from './pages/TagVerificationPage'
import { TrackClothesPage } from './pages/TrackClothesPage'
import { UserManagementPage } from './pages/UserManagementPage'
import type {
  Complaint,
  LaundryBatch,
  LaundryRequest,
  NotificationItem,
  PageKey,
  ScheduleSlot,
  StaffMember,
} from './types'

function WorkspaceContent() {
  const { user, loading } = useAuth()
  const { showToast } = useToast()

  const [activePage, setActivePage] = useState<PageKey>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const [requests, setRequests] = useState<LaundryRequest[]>([])
  const [batches, setBatches] = useState<LaundryBatch[]>([])
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [slots, setSlots] = useState<ScheduleSlot[]>([])
  const [slotAlternatives, setSlotAlternatives] = useState<ScheduleSlot[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [staff, setStaff] = useState<StaffMember[]>([])

  const refreshWorkspace = useCallback(async () => {
    if (!user) return
    try {
      const [reqRes, batchRes, cmpRes, schedRes, notifRes, staffRes] =
        await Promise.all([
          api.listRequests(),
          api.listBatches(),
          api.listComplaints(),
          api.listSchedules(),
          api.listNotifications(),
          api.listStaff(),
        ])
      setRequests(reqRes.requests)
      setBatches(batchRes.batches)
      setComplaints(cmpRes.complaints)
      setSlots(schedRes.slots)
      setSlotAlternatives(schedRes.recommended_alternatives)
      setNotifications(notifRes.notifications)
      setUnreadCount(notifRes.unread_count)
      setStaff(staffRes.staff)
      setSelectedRequestId((prev) => prev || reqRes.requests[0]?.id || null)
    } catch {
      // Handled gracefully per endpoint
    }
  }, [user])

  useEffect(() => {
    if (user) {
      refreshWorkspace()
    }
  }, [user, refreshWorkspace])

  if (loading) {
    return <LoadingScreen />
  }

  if (!user) {
    return <AuthPage />
  }

  const handleSearchSubmit = async (query: string) => {
    const q = query.trim().toUpperCase()
    const matchingReq = requests.find(
      (r) =>
        r.id.toUpperCase().includes(q) ||
        r.student_name.toUpperCase().includes(q) ||
        r.pickup_code.toUpperCase() === q
    )
    if (matchingReq) {
      setSelectedRequestId(matchingReq.id)
      setActivePage('track-clothes')
      showToast(`Navigated to ${matchingReq.id}`, 'info')
      return
    }
    if (q.startsWith('TAG-') || q.startsWith('ITM-')) {
      setActivePage(user.role === 'student' ? 'track-clothes' : 'tag-verification')
      return
    }
    showToast(`No active request matched "${query}"`, 'info')
  }

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id)
      refreshWorkspace()
    } catch {
      // ignore
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead()
      refreshWorkspace()
      showToast('All notifications marked read', 'info')
    } catch {
      // ignore
    }
  }

  const navConfig = ALL_NAV_ITEMS.find((n) => n.key === activePage)
  const isAllowed = !navConfig || navConfig.roles.includes(user.role)

  const renderPage = () => {
    if (!isAllowed) {
      return (
        <GlassCard className="max-w-lg mx-auto text-center space-y-4 py-10">
          <ShieldAlert className="w-10 h-10 text-[#F2B84B] mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Role Access Restricted
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Your current role (<strong>{user.role}</strong>) does not have permission
            to view <strong>{navConfig?.label}</strong>.
          </p>
          <button
            onClick={() => setActivePage('dashboard')}
            className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            Return to Dashboard
          </button>
        </GlassCard>
      )
    }

    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardPage
            requests={requests}
            complaints={complaints}
            slots={slots}
            notifications={notifications}
            onNavigate={setActivePage}
            onSelectRequest={setSelectedRequestId}
          />
        )
      case 'my-laundry':
        return (
          <MyLaundryPage
            requests={requests}
            onNavigate={setActivePage}
            onSelectRequest={setSelectedRequestId}
            onRefresh={refreshWorkspace}
          />
        )
      case 'new-request':
        return (
          <NewRequestPage
            slots={slots}
            onCreated={(created) => {
              setSelectedRequestId(created.id)
              refreshWorkspace()
            }}
            onNavigate={setActivePage}
          />
        )
      case 'track-clothes':
        return (
          <TrackClothesPage
            requests={requests}
            selectedRequestId={selectedRequestId}
            onSelectRequest={setSelectedRequestId}
            onRefresh={refreshWorkspace}
          />
        )
      case 'pickup-delivery':
        return <PickupDeliveryPage onRefresh={refreshWorkspace} />
      case 'laundry-history':
        return (
          <LaundryHistoryPage
            requests={requests}
            onSelectRequest={setSelectedRequestId}
            onNavigate={setActivePage}
          />
        )
      case 'batches':
        return (
          <BatchesPage
            requests={requests}
            batches={batches}
            complaints={complaints}
            staff={staff}
            onSelectRequest={setSelectedRequestId}
            onNavigate={setActivePage}
            onRefresh={refreshWorkspace}
          />
        )
      case 'inventory':
        return <InventoryPage />
      case 'tag-verification':
        return <TagVerificationPage onRefresh={refreshWorkspace} />
      case 'staff-management':
        return <StaffManagementPage staff={staff} onRefresh={refreshWorkspace} />
      case 'schedule-management':
        return (
          <SchedulePage
            slots={slots}
            alternatives={slotAlternatives}
            onNavigate={setActivePage}
            onRefresh={refreshWorkspace}
          />
        )
      case 'report-issue':
        return (
          <ReportIssuePage
            requests={requests}
            onCreated={() => refreshWorkspace()}
            onNavigate={setActivePage}
          />
        )
      case 'dispute-center':
        return (
          <DisputeCenterPage
            complaints={complaints}
            onNavigate={setActivePage}
            onRefresh={refreshWorkspace}
          />
        )
      case 'resolution-history':
        return <ResolutionHistoryPage complaints={complaints} />
      case 'analytics':
        return <AnalyticsPage />
      case 'reports':
        return <ReportsPage requests={requests} complaints={complaints} />
      case 'notifications':
        return (
          <NotificationsPage
            notifications={notifications}
            onMarkRead={handleMarkRead}
            onMarkAllRead={handleMarkAllRead}
          />
        )
      case 'user-management':
        return <UserManagementPage />
      case 'settings':
        return <SettingsPage />
      case 'help-support':
        return <HelpSupportPage />
      default:
        return null
    }
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onSearchSubmit={handleSearchSubmit}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkRead={handleMarkRead}
      onMarkAllRead={handleMarkAllRead}
      onSelectRequest={setSelectedRequestId}
      onDataChanged={refreshWorkspace}
    >
      {renderPage()}
    </AppShell>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DemoProvider>
            <WorkspaceContent />
          </DemoProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
