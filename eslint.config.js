import js from '@eslint/js'
import { readFileSync } from 'node:fs'
import globals from 'globals'
import hooks from 'eslint-plugin-react-hooks'
import refresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

const reusedFiles = JSON.parse(
  readFileSync(new URL('./reuse-manifest.json', import.meta.url), 'utf8'),
).files.map(({ destination }) => destination)

export default tseslint.config(
  {
    ignores: [
      'dist/**', 'storybook-static/**', 'test-results/**', 'playwright-report/**',
      'tests/localhost/.isolated-*/**', 'tests/localhost/.results/**',
      ...reusedFiles.filter((file) => !file.startsWith('src/components/') && !file.startsWith('src/features/') && !file.startsWith('tests/e2e/') && !file.startsWith('tests/integration/')),
      'tests/domain/event-bus.test.mjs',
      'tests/domain/product-normalizer.test.mjs',
      'tests/domain/related-product-selectors.test.mjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks, 'react-refresh': refresh },
    rules: {
      ...hooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
    },
  },
)
