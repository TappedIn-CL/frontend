/** Canonical user interest labels (onboarding + profile settings). */
export const USER_INTEREST_OPTIONS = [
  'Music',
  'Nightlife',
  'Sports',
  'Food & Drink',
  'Arts',
  'Comedy',
  'Wellness',
  'Networking',
  'Fashion',
] as const

export type UserInterest = (typeof USER_INTEREST_OPTIONS)[number]

/** Onboarding grid — labels match {@link USER_INTEREST_OPTIONS}. */
export const ONBOARDING_INTERESTS: readonly { label: UserInterest; img: string }[] = [
  { label: 'Comedy', img: '/interests/culture.png' },
  { label: 'Food & Drink', img: '/interests/food.png' },
  { label: 'Wellness', img: '/interests/wellness.png' },
  { label: 'Sports', img: '/interests/sports.png' },
  { label: 'Nightlife', img: '/interests/nightlife.png' },
  { label: 'Networking', img: '/interests/networking.png' },
  { label: 'Music', img: '/interests/music.png' },
  { label: 'Fashion', img: '/interests/dates.png' },
  { label: 'Arts', img: '/interests/crafts.png' },
]
