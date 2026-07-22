import { test as base, expect, Page, BrowserContext } from '@playwright/test';

export const test = base.extend<{ page: Page; context: BrowserContext }>(
  {
    // Use default fixtures
  }
);

// Attach artifacts on failure
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    try {
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach('screenshot', { body: screenshot, contentType: 'image/png' });
    } catch (e) {
      // ignore
    }

    try {
      const html = await page.content();
      await testInfo.attach('page-source', { body: Buffer.from(html, 'utf-8'), contentType: 'text/html' });
    } catch (e) {}

    // Attach console logs if present
    // Note: For heavy logs, consider writing to files instead
  }
});

export { expect };
