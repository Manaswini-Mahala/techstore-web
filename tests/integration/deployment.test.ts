import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createServer, resolveConfig } from 'vite'
import type { IndexHtmlTransformContext, MinimalPluginContextWithoutEnvironment } from 'vite'
import { afterEach, describe, expect, it, vi } from 'vitest'

const root = process.cwd()
const template = await readFile(join(root, 'index.html'), 'utf8')

async function policyFor(command: 'build' | 'serve', context: IndexHtmlTransformContext) {
  const config = await resolveConfig({ logLevel: 'silent' }, command)
  const hook = config.plugins.find(({ name }) => name === 'foundation-content-policy')?.transformIndexHtml
  if (!hook) throw new Error('The application CSP transformation is missing.')
  const transform = typeof hook === 'function' ? hook : hook.handler
  const pluginContext: MinimalPluginContextWithoutEnvironment = {
    debug: vi.fn(), info: vi.fn(), warn: vi.fn(),
    error(error) { throw typeof error === 'string' ? new Error(error) : error },
    meta: { rollupVersion: 'test', rolldownVersion: 'test', viteVersion: 'test', watchMode: command === 'serve' },
  }
  const result = await transform.call(pluginContext, template, context)
  if (typeof result !== 'string') throw new Error('Expected the transformed application document.')
  return new DOMParser().parseFromString(result, 'text/html')
    .querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')
}

afterEach(() => vi.unstubAllEnvs())

describe('static deployment boundaries', () => {
  it.each(['production', 'staging', 'development'])('rejects customer activation in a %s build', async (mode) => {
    vi.stubEnv('VITE_CUSTOMER_API_ENABLED', 'true')
    await expect(resolveConfig({ mode, logLevel: 'silent' }, 'build')).rejects.toThrow('Customer APIs are development-only')
  })

  it.each(['', 'TRUE', 'invalid'])('rejects a malformed customer flag %j at build time', async (flag) => {
    vi.stubEnv('VITE_CUSTOMER_API_ENABLED', flag)
    await expect(resolveConfig({ logLevel: 'silent' }, 'build')).rejects.toThrow('VITE_CUSTOMER_API_ENABLED=false or unset')
  })

  it.each([undefined, 'false'])('builds a restricted production CSP with the customer flag %s', async (flag) => {
    vi.stubEnv('VITE_CUSTOMER_API_ENABLED', flag)
    const policy = await policyFor('build', { path: '/', filename: 'index.html' })
    expect(policy).toContain("script-src 'self';")
    expect(policy).toContain('https://dummyjson.com https://api.frankfurter.dev')
    expect(policy).toContain("img-src 'self' data: https://cdn.dummyjson.com;")
    expect(policy).toContain("object-src 'none'; base-uri 'self'; form-action 'none'")
    expect(policy).not.toMatch(/localhost|wss?:|\*|__[A-Z_]+__/)
  })

  it.each(['false', 'true'])('preserves development HMR with the customer flag %s', async (flag) => {
    vi.stubEnv('VITE_CUSTOMER_API_ENABLED', flag)
    const server = await createServer({
      logLevel: 'silent',
      server: { middlewareMode: true, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    })
    try {
      const policy = await policyFor('serve', { path: '/', filename: 'index.html', server })
      expect(policy).toContain("script-src 'self' 'unsafe-inline';")
      expect(policy).toContain('ws://localhost:4191')
      expect(policy?.includes('http://localhost:3003')).toBe(flag === 'true')
    } finally {
      await server.close()
    }
  })

  it('scopes static error documents without disabling the Pages SPA fallback', async () => {
    const entries = await readdir(join(root, 'public'))
    expect(entries).not.toContain('404.html')
    expect(entries).not.toContain('_redirects')
    for (const directory of ['assets', 'fonts', 'icons']) {
      const html = await readFile(join(root, 'public', directory, '404.html'), 'utf8')
      const document = new DOMParser().parseFromString(html, 'text/html')
      expect(document.querySelector('h1')?.textContent).toBe('Asset not found')
      expect(document.querySelector('script, link, img')).toBeNull()
      expect(document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content'))
        .toContain("default-src 'none'")
    }
  })
})
