// Builds the static site into site/: the page from project-page/ and the images
// from examples/. Fails if the page references an image that is missing or is
// not a JPEG. No dependencies.
import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = path.join(root, 'site')
const examples = path.join(root, 'examples')

await rm(site, { recursive: true, force: true })
await cp(path.join(root, 'project-page'), site, { recursive: true, filter: (src) => !path.basename(src).startsWith('.') })
await mkdir(path.join(site, 'assets'), { recursive: true })
for (const name of await readdir(examples)) {
  if (name.endsWith('.jpg')) await cp(path.join(examples, name), path.join(site, 'assets', name))
}

const html = await readFile(path.join(site, 'index.html'), 'utf8')
const refs = new Set([...html.matchAll(/\b(?:src|data-image)="(assets\/[^"]+)"/g)].map((m) => m[1]))
if (!refs.size) throw new Error('build-site: the page references no images')
for (const ref of refs) {
  const bytes = await readFile(path.join(site, ref)).catch(() => null)
  if (!bytes || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`build-site: ${ref} is missing or not a JPEG`)
}
console.log(`build-site: built site/ with ${refs.size} referenced images`)
