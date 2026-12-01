import { expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

/**
 * Visual regression of the design system: every Storybook story, light and
 * dark, compared with the approved screenshots in __screenshots__.
 * Update them on purpose with `npm run test:visual -- --update-snapshots`.
 */
const index = 'dist/storybook/index.json';
const entries: Record<string, { id: string; type: string; title: string; name: string }> = existsSync(index)
  ? JSON.parse(readFileSync(index, 'utf8')).entries
  : {};
const stories = Object.values(entries).filter((e) => e.type === 'story');

test.skip(stories.length === 0, 'Build Storybook first: npm run build-storybook');

for (const story of stories) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${story.title} / ${story.name} (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=theme:${theme}`);
      await page.locator('#storybook-root > *').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${story.id}-${theme}.png`, { fullPage: true, animations: 'disabled' });
    });
  }
}
