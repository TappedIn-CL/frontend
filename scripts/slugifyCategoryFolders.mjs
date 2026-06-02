/**
 * Rename CategoryImages subfolders to URL-safe lowercase slugs.
 * Uses a temp name when only casing changes (macOS-safe).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '../public/CategoryImages')

const RENAME = {
  Arts: 'arts',
  Comedy: 'comedy',
  Family: 'family',
  Fashion: 'fashion',
  'Food & Drink': 'food-drink',
  Music: 'music',
  Networking: 'networking',
  Nightlife: 'nightlife',
  Other: 'other',
  Sports: 'sports',
  Wellness: 'wellness',
}

function renameDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`skip missing: ${src}`)
    return
  }
  if (src === dest) return
  if (fs.existsSync(dest)) {
    console.warn(`skip, already exists: ${dest}`)
    return
  }
  const temp = `${dest}.__tmp__`
  if (fs.existsSync(temp)) fs.rmSync(temp, { recursive: true, force: true })
  fs.renameSync(src, temp)
  fs.renameSync(temp, dest)
  console.log(`${path.basename(src)} -> ${path.basename(dest)}`)
}

for (const [from, to] of Object.entries(RENAME)) {
  renameDir(path.join(ROOT, from), path.join(ROOT, to))
}
