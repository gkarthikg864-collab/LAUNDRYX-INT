import { motion } from 'framer-motion'
import { BrandLogo } from './BrandLogo'

export function LoadingScreen() {
  return (
    <div className="min-h-screen w-full relative flex items-center justify-center p-6">
      <div className="laundryx-bg-layer" />
      <div className="laundryx-overlay auth-showcase" />

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="glass-panel rounded-3xl px-10 py-9 max-w-md w-full text-center flex flex-col items-center gap-5"
      >
        <motion.div
          animate={{ rotate: [0, 3, -3, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BrandLogo size="lg" showTagline />
        </motion.div>

        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mt-2">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#35C6E8] to-[#80D8EF]"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ width: '55%' }}
          />
        </div>

        <p className="text-xs uppercase tracking-[0.2em] text-slate-600 dark:text-[#80D8EF]">
          Initializing Campus Laundry Workspace...
        </p>
      </motion.div>
    </div>
  )
}
