import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Moon,
  ShieldAlert,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react'
import { api } from '../api/client'
import { BrandLogo } from '../components/BrandLogo'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import { useDemo } from '../context/DemoContext'
import { useTheme } from '../context/ThemeContext'
import type { DemoAccount, UserRole } from '../types'

export function AuthPage() {
  const { login, register } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { startDemo } = useDemo()
  const { showToast } = useToast()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('aarav.student@lpu.demo')
  const [password, setPassword] = useState('Student@123')
  const [showPass, setShowPass] = useState(false)
  const [busy, setBusy] = useState(false)
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([])

  // Registration fields
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regRole, setRegRole] = useState<UserRole>('student')
  const [regPhone, setRegPhone] = useState('')
  const [regNo, setRegNo] = useState('')
  const [regBlock, setRegBlock] = useState('BH-2')
  const [regRoom, setRegRoom] = useState('B-204')
  const [regSlot, setRegSlot] = useState('08:00 AM - 10:00 AM')

  useEffect(() => {
    api
      .demoAccounts()
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(email, password)
        showToast('Signed in to LAUNDRYX workspace', 'success')
      } else {
        await register({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          phone: regPhone,
          registration_no: regNo,
          hostel_block: regBlock,
          room_number: regRoom,
          preferred_slot: regSlot,
        })
        showToast('Account registered & signed in!', 'success')
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Authentication failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleDemoQuickLogin = async (acc: DemoAccount, launchGuided = false) => {
    setBusy(true)
    try {
      await login(acc.email, acc.password_hint)
      if (launchGuided) {
        startDemo()
      }
      showToast(`Signed in with Demo Account: ${acc.label}`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo login failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between p-4 sm:p-8">
      <div className="laundryx-bg-layer" />
      <div className="laundryx-overlay auth-showcase" />

      {/* Top minimal bar */}
      <div className="flex items-center justify-between max-w-7xl w-full mx-auto">
        <BrandLogo size="md" showTagline />
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl glass-card text-slate-700 dark:text-sky-200"
          title="Toggle Dark / Light Theme"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#F2B84B]" />
          ) : (
            <Moon className="w-4 h-4 text-[#102A43]" />
          )}
        </button>
      </div>

      {/* Main dual layout */}
      <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
        {/* Left value proposition */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card border border-[#35C6E8]/40 text-xs font-bold text-[#35C6E8]">
            <span>LPU INTEGRATED PROJECT (INT) · PROBLEM P21</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            Eliminating{' '}
            <span className="text-[#35C6E8]">Laundry Day Roulette</span> in
            University Hostels.
          </h1>

          <p className="text-base text-slate-700 dark:text-slate-200 max-w-xl leading-relaxed">
            Transparent 8-stage garment tracking, QR item-tag verification, smart
            peak-load slot scheduling, and verifiable complaint resolution built for
            hostel students, laundry operators, and wardens.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            {[
              '8-Stage Live Tracking Timeline',
              'QR Garment Tag Verification',
              'Smart Weekend Capacity Alerts',
              'Audited Dispute Resolution Desk',
            ].map((feature) => (
              <div
                key={feature}
                className="glass-card rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <CheckCircle2 className="w-4 h-4 text-[#35C98B] shrink-0" />
                {feature}
              </div>
            ))}
          </div>

          {/* Academic prototype disclaimer */}
          <div className="glass-panel rounded-2xl p-4 max-w-xl border border-[#F2B84B]/35 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#F2B84B] shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">
                Academic Prototype Notice:
              </strong>{' '}
              Authentication and seeded datasets are configured for LPU INT academic
              demonstration and testing; they do not claim production-grade enterprise
              security hardening.
            </p>
          </div>
        </motion.div>

        {/* Right glass auth card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="lg:col-span-6 max-w-lg w-full lg:ml-auto"
        >
          <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex rounded-xl p-1 bg-white/10 border border-white/15 mb-6">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'login'
                    ? 'bg-[#35C6E8] text-[#071525] shadow'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'register'
                    ? 'bg-[#35C6E8] text-[#071525] shadow'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1.5">
                    Campus Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    placeholder="name@lpu.demo"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="glass-input w-full rounded-xl pl-3.5 pr-10 py-2.5 text-sm"
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition shadow-[0_0_24px_rgba(53,198,232,0.3)] disabled:opacity-60"
                >
                  <span>{busy ? 'Signing in...' : 'Sign In to LAUNDRYX'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Full Name
                    </label>
                    <input
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="e.g. Ananya Verma"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Role
                    </label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as UserRole)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="student">Hostel Student</option>
                      <option value="staff">Laundry Staff</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="ananya@lpu.in"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Password (min 6 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Reg / ID No.
                    </label>
                    <input
                      value={regNo}
                      onChange={(e) => setRegNo(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="122XXXXX"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Hostel Block
                    </label>
                    <select
                      value={regBlock}
                      onChange={(e) => setRegBlock(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      {['BH-1', 'BH-2', 'BH-3', 'BH-4', 'GH-1', 'GH-2'].map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Room No.
                    </label>
                    <input
                      value={regRoom}
                      onChange={(e) => setRegRoom(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="B-204"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Phone
                    </label>
                    <input
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="+91 98765 00000"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-sky-200 mb-1">
                      Preferred Slot
                    </label>
                    <select
                      value={regSlot}
                      onChange={(e) => setRegSlot(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option>08:00 AM - 10:00 AM</option>
                      <option>10:00 AM - 12:00 PM</option>
                      <option>04:00 PM - 06:00 PM</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition disabled:opacity-60"
                >
                  <span>{busy ? 'Creating Account...' : 'Register & Enter Workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Clearly labeled Demo Accounts */}
            <div className="mt-6 pt-5 border-t border-white/15">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-[#80D8EF]">
                  <UserCheck className="w-3.5 h-3.5 text-[#35C6E8]" />
                  Labeled Demo Accounts (Academic Prototype)
                </span>
                {demoAccounts[0] && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoQuickLogin(demoAccounts[0], true)}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#35C6E8] hover:underline"
                  >
                    <Sparkles className="w-3 h-3" />
                    Guided Faculty Demo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoQuickLogin(acc, false)}
                    className="text-left p-2.5 rounded-xl bg-white/5 hover:bg-[#35C6E8]/15 border border-white/15 hover:border-[#35C6E8]/45 transition group"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {acc.label}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#35C6E8]/20 text-[#35C6E8]">
                        {acc.role}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-300 truncate mt-0.5">
                      {acc.email} · {acc.password_hint}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto text-center sm:flex sm:items-center sm:justify-between text-xs text-slate-600 dark:text-slate-400">
        <span>LAUNDRYX · Smart Hostel Laundry Management System (LPU INT P21)</span>
        <span>Every Cloth Accounted For. Every Laundry Day Predictable.</span>
      </footer>
    </div>
  )
}
