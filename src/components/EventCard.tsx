import { Heart } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORY_PLACEHOLDER_FALLBACK } from '../lib/categoryEventImages'

type FriendUser = { id: string; username: string | null; avatar_url: string | null }

export type EventCardProps = {
  imageUrl?: string
  name: string
  recommendationScore: number
  time: string
  date: string
  address: string
  priceLabel?: string
  liked?: boolean
  onLikeToggle?: () => void
  friendsGoing?: FriendUser[]
}

export default function EventCard({
  imageUrl,
  name,
  recommendationScore,
  time,
  date,
  address,
  priceLabel,
  liked = false,
  onLikeToggle,
  friendsGoing,
}: EventCardProps) {
  const visibleFriends = (friendsGoing ?? []).slice(0, 4)
  const friendCount = (friendsGoing ?? []).length
  const scorePercent = `${Math.round(recommendationScore * 10)}%`
  const [imgSrc, setImgSrc] = useState(imageUrl)
  const navigate = useNavigate()

  const toDateKey = (d: string) => {
    const [m, day, y] = d.split('/')
    return `${y}-${m.padStart(2, '0')}-${day.padStart(2, '0')}`
  }

  useEffect(() => {
    setImgSrc(imageUrl)
  }, [imageUrl])

  return (
    <div
      className="relative h-76.75 w-full shrink-0 rounded-[20px] shadow-[1px_1px_5px_0px_rgba(46,36,7,0.11)]"
      style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.7), #ffffff)' }}
    >
      {/* Image */}
      <div className="absolute left-3 right-3 top-3 h-49.25 overflow-hidden rounded-[15px] bg-stone-200">
        {imgSrc && (
          <img
            src={imgSrc}
            alt={name}
            className="h-full w-full object-cover"
            onError={() => {
              if (imgSrc !== CATEGORY_PLACEHOLDER_FALLBACK) {
                setImgSrc(CATEGORY_PLACEHOLDER_FALLBACK)
              }
            }}
          />
        )}
        {/* Friends going pill — top-left, inline with heart */}
        {friendCount > 0 && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-white/90 px-2 py-1 shadow-sm">
            <div className="flex items-center">
              {visibleFriends.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); navigate(`/friend/${f.id}/calendar`, { state: { dateKey: toDateKey(date) } }) }}
                  className="h-4 w-4 rounded-full border border-white overflow-hidden bg-stone-200 shrink-0 cursor-pointer"
                  style={{ marginLeft: i === 0 ? 0 : -5 }}
                >
                  <img
                    src={f.avatar_url ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(f.username ?? f.id)}`}
                    alt={f.username ?? ''}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
              {friendCount > 4 && (
                <div className="h-4 w-4 rounded-full border border-white bg-stone-300 shrink-0 flex items-center justify-center -ml-[5px]">
                  <span className="text-[5px] font-bold text-stone-600">+{friendCount - 4}</span>
                </div>
              )}
            </div>
            <span className="text-[11px] font-semibold leading-none text-stone-700">
              {friendCount} {friendCount === 1 ? 'friend' : 'friends'}
            </span>
          </div>
        )}
        {/* Heart */}
        <motion.button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onLikeToggle?.() }}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          aria-label={liked ? 'Remove from saved' : 'Save event'}
          aria-pressed={liked}
          className="absolute right-2.5 top-2.5 flex items-center justify-center rounded-full bg-white/90 p-1.5 shadow-sm"
        >
          <Heart
            className={`h-4.5 w-4.5 ${liked ? 'text-[#ff5656]' : 'text-stone-400'}`}
            strokeWidth={2}
            fill={liked ? 'currentColor' : 'none'}
          />
        </motion.button>
      </div>

      {/* Info */}
      <div className="absolute bottom-0 left-3 right-3 top-55.25 flex flex-col gap-1.5">
        {/* Name + score badge */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-[21px] leading-none text-black" style={{ fontFamily: 'Geist, Inter, sans-serif' }}>
            {name}
          </h3>
          <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full bg-[#ff5656]">
            <span className="font-bold text-[13px] leading-none text-white" style={{ fontFamily: 'Geist, Inter, sans-serif' }}>
              {scorePercent}
            </span>
          </div>
        </div>

        {/* Details */}
        <p className="truncate text-[15px] leading-none" style={{ color: '#5c5d6b', fontFamily: 'Geist, Inter, sans-serif' }}>
          {time} | {date}{priceLabel ? ` | ${priceLabel}` : ''}
        </p>
        <p className="truncate text-[15px] leading-none" style={{ color: '#5c5d6b', fontFamily: 'Geist, Inter, sans-serif' }}>
          {address}
        </p>

      </div>
    </div>
  )
}
