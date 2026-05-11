import { Heart } from 'lucide-react';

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
}: EventCardProps) {
  const scorePercent = `${Math.round(recommendationScore * 10)}%`;

  return (
    <div className="flex h-[320px] w-[304px] shrink-0 flex-col gap-[5.6px] rounded-[20px] bg-[#D9D9D9] p-3">
      <div className="relative h-[197px] w-full shrink-0 overflow-hidden rounded-[15px] bg-[#c4c4c4]">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onLikeToggle?.();
          }}
          aria-label={liked ? 'Remove from saved' : 'Save event'}
          aria-pressed={liked}
          className={`absolute top-2 right-2 p-1 transition-colors ${liked ? 'text-red-500' : 'text-[#757575]'}`}
        >
          <Heart
            className="h-6 w-6"
            strokeWidth={2}
            fill={liked ? 'currentColor' : 'currentColor'}
          />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-between gap-[5.6px]">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-[17px] font-bold leading-snug text-black">{name}</h3>
          <span className="shrink-0 text-[17px] font-bold leading-snug text-black">
            {scorePercent}
          </span>
        </div>
        <p className="truncate text-[15px] font-normal text-black">
          {time} | {date}{priceLabel ? ` | ${priceLabel}` : ''}
        </p>
        <p className="truncate text-[15px] font-normal text-black">{address}</p>
      </div>
    </div>
  );
}
