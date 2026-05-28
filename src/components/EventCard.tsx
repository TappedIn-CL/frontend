import { Heart } from 'lucide-react';
import type { AttendingFriend } from '../hooks/useFriendAttendance';

export type EventCardProps = {
  imageUrl?: string;
  name: string;
  recommendationScore: number;
  time: string;
  date: string;
  address: string;
  priceLabel?: string;
  liked?: boolean;
  onLikeToggle?: () => void;
  friendsAttending?: AttendingFriend[];
};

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
  friendsAttending = [],
}: EventCardProps) {
  const scorePercent = `${Math.round(recommendationScore * 10)}%`;
  const visibleFriends = friendsAttending.slice(0, 4);
  const extraCount = friendsAttending.length - visibleFriends.length;

  return (
    <div
      className="relative h-76.75 w-full shrink-0 rounded-[20px] shadow-[1px_1px_5px_0px_rgba(46,36,7,0.11)]"
      style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.7), #ffffff)' }}
    >
      {/* Image */}
      <div className="absolute left-3 right-3 top-3 h-49.25 overflow-hidden rounded-[15px] bg-stone-200">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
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
        <p className="truncate text-[15px] font-normal text-black">{address}</p>

        {friendsAttending.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex">
              {visibleFriends.map((friend, i) => (
                <img
                  key={friend.id}
                  src={friend.avatar_url ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(friend.username ?? friend.id)}`}
                  alt={friend.username ?? ''}
                  className="h-[22px] w-[22px] rounded-full object-cover ring-2 ring-[#D9D9D9]"
                  style={{ marginLeft: i > 0 ? '-6px' : '0' }}
                />
              ))}
              {extraCount > 0 && (
                <div
                  className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-stone-400 text-[9px] font-bold text-white ring-2 ring-[#D9D9D9]"
                  style={{ marginLeft: '-6px' }}
                >
                  +{extraCount}
                </div>
              )}
            </div>
            <span className="text-[11px] font-medium text-stone-600">
              {friendsAttending.length === 1 ? '1 friend going' : `${friendsAttending.length} friends going`}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
