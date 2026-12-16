// Checks a deployed (or locally served) copy of the page. No dependencies.
// Usage: node scripts/check-live.mjs [url]
const base = new URL(process.argv[2] || 'https://rl22.github.io/character.md/')
if (!base.pathname.endsWith('/') && !base.pathname.endsWith('.html')) base.pathname += '/'

const failures = []
const get = (url) => fetch(url, { signal: AbortSignal.timeout(20000), cache: 'no-store' })

const page = await get(base)
if (!page.ok) {
  console.error(`FAIL page ${base} returned ${page.status}`)
  process.exit(1)
}
const html = await page.text()

for (const banned of [/<form/i, /formspree/i, /FORM_ENDPOINT/, /without character drift/i, /form-ready/i, /download gate/i]) {
  if (banned.test(html)) failures.push(`page still contains ${banned}`)
}

const refs = new Set([...html.matchAll(/\b(?:src|data-image)="([^"]+\.(?:jpe?g|png|webp))"/gi)].map((m) => m[1]))
if (!refs.size) failures.push('page references no images')
for (const ref of refs) {
  const res = await get(new URL(ref, base))
  const bytes = new Uint8Array(await res.arrayBuffer())
  const isImage =
    (bytes[0] === 0xff && bytes[1] === 0xd8) ||
    (bytes[0] === 0x89 && bytes[1] === 0x50) ||
    (bytes[8] === 0x57 && bytes[9] === 0x45)
  if (!res.ok) failures.push(`${ref}: HTTP ${res.status}`)
  else if (!isImage) failures.push(`${ref}: not an image (${bytes.length} bytes; LFS pointer?)`)
  else if (bytes.length > 300 * 1024) failures.push(`${ref}: ${bytes.length} bytes, over 300 KiB`)
  else console.log(`ok ${ref} ${bytes.length} bytes`)
}

for (const asset of ['styles.css', 'page.js']) {
  const res = await get(new URL(asset, base))
  if (!res.ok) failures.push(`${asset}: HTTP ${res.status}`)
}

// Images published by the previous site that must no longer be served.
const removed = [
  'character-md-preview.png', 'headshot-refined.png', 'headshot-v1.png', 'identity-sheet.png',
  'lifestyle-portrait.png', 'lifestyle-speaking.png', 'lifestyle-v2.png', 'lifestyle-working.png',
  'no-collar.png', 'origin-front.jpeg', 'origin-profile.jpeg', 'origin-three-quarter.jpeg',
]
for (const name of removed) {
  for (const dir of ['assets', 'skills/character-md/assets']) {
    const res = await get(new URL(`${dir}/${name}`, base))
    if (res.ok) failures.push(`removed image still served: ${dir}/${name}`)
  }
}

if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`)
  process.exit(1)
}
console.log(`check-live: ${base} passed (${refs.size} images)`)
