import { useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'

export default function FloatingOrbs() {
  const rawX = useMotionValue(0.5)
  const rawY = useMotionValue(0.5)

  const smoothX = useSpring(rawX, { stiffness: 16, damping: 10, mass: 2 })
  const smoothY = useSpring(rawY, { stiffness: 16, damping: 10, mass: 2 })

  const orb1X = useTransform(smoothX, [0, 1], ['32vw', '-32vw'])
  const orb1Y = useTransform(smoothY, [0, 1], ['26vh', '-26vh'])
  const orb2X = useTransform(smoothX, [0, 1], ['-26vw', '26vw'])
  const orb2Y = useTransform(smoothY, [0, 1], ['-20vh', '20vh'])

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      rawX.set(e.clientX / window.innerWidth)
      rawY.set(e.clientY / window.innerHeight)
    }
    window.addEventListener('mousemove', handleMove)
    return () => window.removeEventListener('mousemove', handleMove)
  }, [rawX, rawY])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        className="absolute rounded-full"
        style={{
          width: '70vw', height: '70vw',
          bottom: '-20vw', left: '-10vw',
          background: 'radial-gradient(circle, rgba(246,173,35,0.45) 0%, rgba(255,180,60,0.22) 40%, transparent 70%)',
          filter: 'blur(60px)',
          x: orb1X, y: orb1Y,
        }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{
          width: '50vw', height: '50vw',
          bottom: '-10vw', right: '-5vw',
          background: 'radial-gradient(circle, rgba(255,200,120,0.35) 0%, rgba(255,160,80,0.15) 45%, transparent 70%)',
          filter: 'blur(80px)',
          x: orb2X, y: orb2Y,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          width: '30vw', height: '30vw',
          top: '-8vw', right: '5vw',
          background: 'radial-gradient(circle, rgba(255,244,220,0.5) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
    </div>
  )
}
