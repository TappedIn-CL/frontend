import { useEffect, useState } from 'react'

// Staggered delays (ms) for the 5 waveform bars — creates a left-to-right sweep
// that reads as "data packets flowing in" rather than a generic spinner.
const BAR_DELAYS = [0, 85, 170, 255, 340]

type Props = {
  phase: string
}

export default function StreamingLoadIndicator({ phase }: Props) {
  const [displayPhase, setDisplayPhase] = useState(phase)
  const [visible, setVisible] = useState(true)

  // Cross-fade the label when the SSE phase changes
  useEffect(() => {
    if (phase === displayPhase) return
    setVisible(false)
    const t = window.setTimeout(() => {
      setDisplayPhase(phase)
      setVisible(true)
    }, 140)
    return () => window.clearTimeout(t)
  }, [phase, displayPhase])

  return (
    <div className="flex flex-col gap-4">
      {/* Waveform bars + phase label */}
      <div className="flex items-center gap-3">
        <div className="flex items-end gap-[3px]" style={{ height: '20px' }}>
          {BAR_DELAYS.map((delay, i) => (
            <span
              key={i}
              className="stream-bar"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
        <span
          className="text-[13px] font-medium text-stone-500 transition-opacity duration-[140ms]"
          style={{ opacity: visible ? 1 : 0 }}
        >
          {displayPhase}
        </span>
      </div>

      {/* Skeleton result cards — shimmer sweeps left→right, signalling data en route */}
      <div className="space-y-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_10px_24px_rgba(0,0,0,0.08)]">
      <div className="grid gap-0 sm:grid-cols-[180px_minmax(0,1fr)]">
        <div className="h-[160px] skeleton-shimmer sm:h-full" />
        <div className="flex flex-col gap-3 p-4">
          <div className="h-5 w-2/3 rounded-md skeleton-shimmer" />
          <div className="h-4 w-1/3 rounded-md skeleton-shimmer" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded skeleton-shimmer" />
            <div className="h-3 w-5/6 rounded skeleton-shimmer" />
          </div>
          <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        </div>
      </div>
    </div>
  )
}
