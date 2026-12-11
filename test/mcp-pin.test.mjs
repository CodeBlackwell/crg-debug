import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The graph engine is the one third-party program this plugin starts, and it reads every
// file of the repo being swept. `.mcp.json` must name ONE exact version of it: a range
// (`>=2.4.0`) lets any later release run on the next cache refresh with no commit here.
// SECURITY.md promises the pin; this is what keeps the promise.

const root = fileURLToPath(new URL('../', import.meta.url))
const mcp = JSON.parse(readFileSync(root + '.mcp.json', 'utf8'))
const server = mcp.mcpServers['code-review-graph']
const spec = server.args[server.args.indexOf('--from') + 1]

test('.mcp.json pins the graph engine to one exact version', () => {
  assert.equal(server.command, 'uvx')
  assert.match(spec, /^code-review-graph-codeblackwell==\d+\.\d+\.\d+$/)
})

test('.mcp.json starts the engine over stdio, with no extras', () => {
  assert.deepEqual(server.args.slice(-2), ['code-review-graph', 'serve'])
  assert.ok(!spec.includes('['), 'an extra such as [embeddings] adds a path that sends code off the machine')
  assert.ok(!server.args.includes('--http'))
})

test('every doc that quotes the launch command quotes the pinned one', () => {
  for (const doc of ['README.md', 'docs/crg-ui/perfect-user.md']) {
    const quoted = readFileSync(root + doc, 'utf8').match(/code-review-graph-codeblackwell[=<>~!]=?[\d.]+/g) || []
    assert.ok(quoted.length > 0, `${doc} no longer quotes the launch command`)
    for (const q of quoted) assert.equal(q, spec, `${doc} quotes ${q}`)
  }
})
