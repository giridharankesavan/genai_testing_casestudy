import { Page } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import logger from '../utils/logger';

export abstract class BasePage {
  protected page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigate(path = '/') {
    logger.info(`Navigating to ${path}`);
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  async title() {
    return this.page.title();
  }

  async takeScreenshot(name: string) {
    try {
      const dir = path.resolve(process.cwd(), 'reports', 'screenshots');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${name}.png`);
      await this.page.screenshot({ path: file, fullPage: true });
      logger.info(`Screenshot saved: ${file}`);
      return file;
    } catch (err) {
      logger.error({ err }, 'Failed to take screenshot');
      return undefined;
    }
  }
}

