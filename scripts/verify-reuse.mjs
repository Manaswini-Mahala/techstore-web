import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('reuse-manifest.json', root), 'utf8'))
assert.equal(manifest.commit, '7d28ce0da1da3f8dc92ff6d4891d452414bc510f')

for (const entry of manifest.files) {
  const file = new URL(entry.destination, root)
  assert.ok(file.href.startsWith(root.href), 'Reuse path must remain inside this repository.')
  const bytes = await readFile(file)
  const hash = createHash('sha256').update(bytes).digest('hex')
  assert.equal(hash, entry.sha256, `${entry.destination}: reused source differs from its recorded snapshot`)
}

console.log(`Verified ${manifest.files.length} byte-identical source and asset snapshots.`)
