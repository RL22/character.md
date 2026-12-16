// Build the same landing page as the local preview, then add the docs export.
import './build-site.mjs'
import { cp, writeFile } from 'node:fs/promises'

await cp('out', 'site/docs', { recursive: true })
await writeFile('site/.nojekyll', '')
