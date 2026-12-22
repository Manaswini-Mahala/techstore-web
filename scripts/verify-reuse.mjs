import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('reuse-manifest.json', root), 'utf8'))
assert.equal(manifest.commit, '7d28ce0da1da3f8dc92ff6d4891d452414bc510f')
assert.equal(manifest.schemaVersion, 2)

for (const entry of manifest.files) {
  assert.ok(['unchanged', 'adapted'].includes(entry.kind), `${entry.destination}: missing reuse classification`)
  assert.match(entry.sourceSha256, /^[a-f0-9]{64}$/)
  if (entry.kind === 'unchanged') assert.equal(entry.sha256, entry.sourceSha256)
  else assert.ok(typeof entry.adaptation === 'string' && entry.adaptation.length > 0, 'Adaptations require a reason.')
  const file = new URL(entry.destination, root)
  assert.ok(file.href.startsWith(root.href), 'Reuse path must remain inside this repository.')
  const bytes = await readFile(file)
  const hash = createHash('sha256').update(bytes).digest('hex')
  assert.equal(hash, entry.sha256, `${entry.destination}: file differs from its recorded migration snapshot`)
}

const unchanged = manifest.files.filter(({ kind }) => kind === 'unchanged').length
console.log(`Verified ${unchanged} unchanged and ${manifest.files.length - unchanged} adapted migration snapshots.`)
