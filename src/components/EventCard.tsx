import { ChevronRight, Heart, Star } from 'lucide-react';
import { colors, textStyles } from '../styles/tokens';

export type EventCardProps = {
  imageUrl?: string;
  name: string;
  recommendationScore: number;
  time: string;
  date: string;
  address: string;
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
  liked = false,
  onLikeToggle,
}: EventCardProps) {
  return (
    <div className="flex w-[324px] flex-col overflow-hidden rounded-[14px] bg-white shadow-[2px_2px_15px_0_rgba(0,0,0,0.25)]">
      <div className="relative m-3 aspect-[3/2] overflow-hidden rounded-[14px] bg-[#d9d9d9]">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onLikeToggle?.();
          }}
          aria-label={liked ? 'Remove from saved' : 'Save event'}
          aria-pressed={liked}
          className={`absolute top-2 right-2 p-1 transition-colors ${
            liked ? 'text-red-600' : 'text-black'
          }`}
        >
          <Heart
            className="h-7 w-7"
            strokeWidth={2}
            fill={liked ? 'currentColor' : 'none'}
          />
        </button>

        <div
          aria-hidden
          className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80"
        >
          <ChevronRight className="h-4 w-4" />
        </div>

        <div
          aria-hidden
          className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1"
        >
          <span
            className="h-1 w-1 rounded-full"
            style={{ backgroundColor: colors.labelSecondary }}
          />
          <span
            className="h-1 w-1 rounded-full opacity-30"
            style={{ backgroundColor: colors.labelSecondary }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1 px-3 pb-3">
        <div className="flex items-start justify-between gap-4">
          <h3 className={`${textStyles.cardHeading} text-black`}>{name}</h3>
          <div className="flex shrink-0 items-center gap-1">
            <Star className="h-4 w-4" fill="currentColor" strokeWidth={0} />
            <span className={`${textStyles.cardRating} text-black`}>
              {recommendationScore.toFixed(1)} / 10
            </span>
          </div>
        </div>
        <p className={`${textStyles.cardSubHeading} text-black`}>
          {time} | {date}
        </p>
        <p className={`${textStyles.cardSubHeading} text-black`}>{address}</p>
      </div>
    </div>
  );
}
