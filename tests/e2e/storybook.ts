import type { Page } from '@playwright/test'

export const storybookOrigin = 'http://127.0.0.1:6006'

export async function openStory(page: Page, component: string, story: string, section: 'components' | 'features' = 'components') {
  const storyId = `${section}-${component}--${story}`
  await page.goto(`${storybookOrigin}/iframe.html?id=${storyId}&viewMode=story`)
  // The supported preparation hook is not a render-success signal. This wait
  // shares the unchanged test deadline; rendering assertions retain their timeout.
  await page.waitForFunction((id) => document.documentElement.dataset.storybookPrepared === id, storyId)
}
