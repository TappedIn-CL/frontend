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

const CANONICAL_BY_LOWER = new Map(
  USER_INTEREST_OPTIONS.map((label) => [label.toLowerCase(), label]),
)

/** Maps legacy onboarding slugs and old profile labels to canonical interests. */
const LEGACY_INTEREST_ALIASES: Record<string, UserInterest> = {
  comedy: 'Comedy',
  food: 'Food & Drink',
  wellness: 'Wellness',
  sports: 'Sports',
  nightlife: 'Nightlife',
  networking: 'Networking',
  music: 'Music',
  fashion: 'Fashion',
  arts: 'Arts',
  culture: 'Comedy',
  dates: 'Fashion',
  crafts: 'Arts',
  'art & culture': 'Arts',
  'arts & culture': 'Arts',
  'shopping & fashion': 'Fashion',
}

export function normalizeInterest(value: string): UserInterest | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  const canonical = CANONICAL_BY_LOWER.get(trimmed.toLowerCase())
  if (canonical) return canonical

  return LEGACY_INTEREST_ALIASES[trimmed.toLowerCase()] ?? null
}

export function normalizeInterests(values: string[] | null | undefined): UserInterest[] {
  if (!values?.length) return []

  const seen = new Set<UserInterest>()
  const out: UserInterest[] = []

  for (const raw of values) {
    const normalized = normalizeInterest(raw)
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized)
      out.push(normalized)
    }
  }

  return out
}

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
