/**
 * One-time: rename CategoryImages/* to 01.jpg … 10.jpg per folder.
 * Usage: node scripts/renameCategoryImages.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '../public/CategoryImages')
const IMAGE_RE = /\.(jpe?g|png|webp)$/i
const KEEP = 10

function listImages(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => IMAGE_RE.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
}

for (const folder of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue
  const dir = path.join(ROOT, folder.name)
  const files = listImages(dir).slice(0, KEEP)
  const temps = files.map((f, i) => {
    const temp = path.join(dir, `__rename_${i}.tmp`)
    fs.renameSync(path.join(dir, f), temp)
    return temp
  })
  temps.forEach((temp, i) => {
    const dest = path.join(dir, `${String(i + 1).padStart(2, '0')}.jpg`)
    fs.renameSync(temp, dest)
  })
  console.log(`${folder.name}: renamed ${files.length} files`)
}
