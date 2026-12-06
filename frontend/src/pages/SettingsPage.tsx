import { useState } from 'react'
import { Bell, Lock, Palette, Save, User as UserIcon } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import type { ThemeMode } from '../types'

export function SettingsPage() {
  const { user, setUserDirect } = useAuth()
  const { theme, setTheme, backdrop, setBackdrop } = useTheme()
  const { showToast } = useToast()

  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [hostelBlock, setHostelBlock] = useState(user?.hostel_block || 'BH-2')
  const [roomNumber, setRoomNumber] = useState(user?.room_number || 'B-408')
  const [preferredSlot, setPreferredSlot] = useState(
    user?.preferred_slot || '08:00 AM - 10:00 AM'
  )
  const [notifyEmail, setNotifyEmail] = useState(user?.notify_email ?? true)
  const [notifyStage, setNotifyStage] = useState(user?.notify_stage ?? true)
  const [notifyPickup, setNotifyPickup] = useState(user?.notify_pickup ?? true)
  const [notifyDispute, setNotifyDispute] = useState(user?.notify_dispute ?? true)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user) return null

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const updated = await api.updateProfile({
        name,
        phone,
        hostel_block: hostelBlock,
        room_number: roomNumber,
        preferred_slot: preferredSlot,
        theme_preference: theme,
        notify_email: notifyEmail,
        notify_stage: notifyStage,
        notify_pickup: notifyPickup,
        notify_dispute: notifyDispute,
      })
      setUserDirect(updated)
      showToast('Profile, hostel, and notification preferences saved!', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleThemeSelect = async (mode: ThemeMode) => {
    setTheme(mode)
    try {
      const updated = await api.updateProfile({ theme_preference: mode })
      setUserDirect(updated)
      showToast(`Theme switched to ${mode}`, 'info')
    } catch {
      // LocalStorage persistence already updated
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      showToast('Password updated successfully!', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password change failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Theme & Visual Preferences */}
      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Appearance & Theme Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted across sessions in browser storage and your user profile
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold mb-2">
              Color Theme Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleThemeSelect(mode)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold capitalize border transition ${
                    theme === mode
                      ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                      : 'bg-white/5 border-white/15 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">
              LAUNDRYX Supplied Backdrop Asset
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBackdrop('brand')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                  backdrop === 'brand'
                    ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                    : 'bg-white/5 border-white/15 text-slate-700 dark:text-slate-200'
                }`}
              >
                Hostel & Washers Brand
              </button>
              <button
                type="button"
                onClick={() => setBackdrop('interior')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                  backdrop === 'interior'
                    ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                    : 'bg-white/5 border-white/15 text-slate-700 dark:text-slate-200'
                }`}
              >
                Blue Laundry Interior
              </button>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile, Hostel Details & Notification Settings */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-7 space-y-6">
          <GlassCard className="space-y-4">
            <div className="flex items-center gap-2.5">
              <UserIcon className="w-5 h-5 text-[#35C6E8]" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Profile & Hostel Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              {user.role === 'student' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Hostel Block
                    </label>
                    <select
                      value={hostelBlock}
                      onChange={(e) => setHostelBlock(e.target.value)}
                      className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                    >
                      {['BH-1', 'BH-2', 'BH-3', 'BH-4', 'GH-1', 'GH-2'].map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Room Number
                    </label>
                    <input
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      Preferred Collection Window
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                    >
                      <option>08:00 AM - 10:00 AM</option>
                      <option>10:00 AM - 12:00 PM</option>
                      <option>04:00 PM - 06:00 PM</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="w-4 h-4 text-[#35C6E8]" />
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Notification Preferences
                </span>
              </div>

              {[
                {
                  label: 'Email alerts for collection confirmations',
                  val: notifyEmail,
                  set: setNotifyEmail,
                },
                {
                  label: 'Stage progression updates (Washing, Drying, Inspection)',
                  val: notifyStage,
                  set: setNotifyStage,
                },
                {
                  label: 'Ready-for-pickup verification code alerts',
                  val: notifyPickup,
                  set: setNotifyPickup,
                },
                {
                  label: 'Complaint & dispute resolution updates',
                  val: notifyDispute,
                  set: setNotifyDispute,
                },
              ].map((pref) => (
                <label
                  key={pref.label}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs cursor-pointer"
                >
                  <span className="text-slate-700 dark:text-slate-200">
                    {pref.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={pref.val}
                    onChange={(e) => pref.set(e.target.checked)}
                    className="rounded accent-[#35C6E8]"
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-xs flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {busy ? 'Saving...' : 'Save Preferences'}
            </button>
          </GlassCard>
        </form>

        {/* Password Settings */}
        <form onSubmit={handleChangePassword} className="lg:col-span-5">
          <GlassCard className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#35C6E8]" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Password Settings
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Academic prototype credential update
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#35C6E8]/20 border border-white/15 text-xs font-extrabold text-slate-800 dark:text-white transition"
            >
              Update Password
            </button>
          </GlassCard>
        </form>
      </div>
    </div>
  )
}
