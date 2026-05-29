import { motion } from 'framer-motion'
import logoIcon from '../assets/logo-icon.png'

export default function LoadingSpinner({
  size = 'lg',
  label,
}: {
  size?: 'sm' | 'lg'
  label?: string
}) {
  if (size === 'sm') {
    return (
      <div className="flex flex-col items-start gap-3 py-1">
        <motion.img
          src={logoIcon}
          alt=""
          className="h-7 w-7 object-contain"
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block h-1.5 w-1.5 rounded-full bg-[#f6ad23]"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center gap-5">
      <div className="relative flex items-center justify-center" style={{ width: 96, height: 96 }}>
        {/* Outer ripple */}
        <motion.span
          className="absolute rounded-full"
          style={{ width: 96, height: 96, border: '1.5px solid #f6c89a' }}
          animate={{ scale: [1, 1.75], opacity: [0.6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0 }}
        />
        {/* Inner ripple */}
        <motion.span
          className="absolute rounded-full"
          style={{ width: 96, height: 96, border: '1.5px solid #f6c89a' }}
          animate={{ scale: [1, 1.4], opacity: [0.75, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0.6 }}
        />
        {/* Logo */}
        <motion.img
          src={logoIcon}
          alt="TappedIn"
          className="relative h-16 w-16 object-contain"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      {label && (
        <p className="text-[13px] font-medium text-stone-400 font-sans tracking-wide">{label}</p>
      )}
    </div>
  )
}
