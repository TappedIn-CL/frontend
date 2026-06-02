/** Must match backend/agent/taxonomy.py CATEGORIES */
export const VALID_CATEGORIES = [
  'Music',
  'Food & Drink',
  'Arts',
  'Nightlife',
  'Comedy',
  'Wellness',
  'Networking',
  'Sports',
  'Family',
  'Fashion',
  'Other',
] as const

const VALID_CATEGORY_SET = new Set<string>(VALID_CATEGORIES)

/**
 * Maps DB category → exact folder name under public/CategoryImages/.
 * Must match disk (case-sensitive on Linux deploys).
 */
const CATEGORY_FOLDER: Record<string, string> = {
  Music: 'Music',
  'Food & Drink': 'food-drink',
  Arts: 'Arts',
  Nightlife: 'Nightlife',
  Comedy: 'Comedy',
  Wellness: 'Wellness',
  Networking: 'Networking',
  Sports: 'Sports',
  Family: 'Family',
  Fashion: 'Fashion',
  Other: 'Other',
}

const IMAGES_PER_CATEGORY = 10
const FALLBACK_FOLDER = 'Other'

function normalizeCategoryLabel(category: string | null | undefined): string | null {
  if (!category) return null
  const trimmed = category.trim()
  if (VALID_CATEGORY_SET.has(trimmed)) return trimmed
  const match = VALID_CATEGORIES.find(
    (c) => c.toLowerCase() === trimmed.toLowerCase(),
  )
  return match ?? null
}

export function categoryFolderSlug(category: string | null | undefined): string {
  const label = normalizeCategoryLabel(category)
  if (label && CATEGORY_FOLDER[label]) return CATEGORY_FOLDER[label]
  return FALLBACK_FOLDER
}

function categoryImagesBase(): string {
  const base = import.meta.env.BASE_URL ?? '/'
  return `${base.endsWith('/') ? base : `${base}/`}CategoryImages`
}

export function categoryImageUrl(
  category: string | null | undefined,
  variant: number,
): string {
  const folder = categoryFolderSlug(category)
  const n = Math.min(IMAGES_PER_CATEGORY, Math.max(1, Math.floor(variant)))
  const file = `${String(n).padStart(2, '0')}.jpg`
  return `${categoryImagesBase()}/${encodeURIComponent(folder)}/${file}`
}

export function isCategoryPlaceholderUrl(url: string | undefined): boolean {
  if (!url) return false
  return url.includes('/CategoryImages/')
}

/** Only trust remote http(s) URLs; ignore broken relative/API paths. */
export function isApiImageUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim()
  if (!trimmed) return false
  if (isCategoryPlaceholderUrl(trimmed)) return false
  return /^https?:\/\//i.test(trimmed)
}

export function resolveEventImageUrl(
  apiImageUrl: string | null | undefined,
  category: string | null | undefined,
  variant: number,
): string {
  if (isApiImageUrl(apiImageUrl)) return apiImageUrl!.trim()
  return categoryImageUrl(category, variant)
}

function pickVariant(forbidden: Set<number>): number {
  const pool: number[] = []
  for (let v = 1; v <= IMAGES_PER_CATEGORY; v++) {
    if (!forbidden.has(v)) pool.push(v)
  }
  return pool[Math.floor(Math.random() * pool.length)] ?? 1
}

type CategoryImageItem = {
  category: string | null | undefined
  imageUrl?: string
}

export function assignImageVariants<T extends CategoryImageItem>(
  items: T[],
): (T & { imageVariant?: number; imageUrl: string })[] {
  let prevFolder: string | null = null
  let prevVariant: number | null = null

  return items.map((item) => {
    if (isApiImageUrl(item.imageUrl)) {
      prevFolder = null
      prevVariant = null
      return { ...item, imageUrl: item.imageUrl!.trim() }
    }

    const folder = categoryFolderSlug(item.category)
    const forbidden = new Set<number>()
    if (prevFolder === folder && prevVariant != null) {
      forbidden.add(prevVariant)
    }

    const variant = pickVariant(forbidden)
    prevFolder = folder
    prevVariant = variant

    return {
      ...item,
      imageVariant: variant,
      imageUrl: categoryImageUrl(item.category, variant),
    }
  })
}

export function applyRailImages<T extends CategoryImageItem>(
  events: T[],
): (T & { imageVariant?: number; imageUrl: string })[] {
  return assignImageVariants(events)
}

export function applySingleEventPlaceholder<T extends CategoryImageItem>(
  event: T,
): T & { imageVariant?: number; imageUrl: string } {
  if (isApiImageUrl(event.imageUrl)) {
    return { ...event, imageUrl: event.imageUrl!.trim() }
  }
  const variant = pickVariant(new Set())
  return {
    ...event,
    imageVariant: variant,
    imageUrl: categoryImageUrl(event.category, variant),
  }
}

export const CATEGORY_PLACEHOLDER_FALLBACK = categoryImageUrl('Other', 1)
