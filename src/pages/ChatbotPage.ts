import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import logger from '../utils/logger';

export class ChatbotPage extends BasePage {
  readonly widgetRoot: Locator;
  readonly launcherButton: Locator;
  readonly inputBox: Locator;
  readonly sendButton: Locator;
  readonly messagesList: Locator;
  readonly languageToggle: Locator;
  readonly typingIndicator: Locator;
  readonly fallbackMessageLocator: Locator;

  constructor(page: Page) {
    super(page);
    // Strong, resilient locators with fallbacks
    this.widgetRoot = page.locator('#uask-chat-widget');
    this.launcherButton = page.locator('#uask-chat-launcher, button[aria-label="Open chat"], button:has-text("Chat")');
    this.inputBox = page.locator('textarea[aria-label="Chat input"], input[aria-label="Chat input"], textarea[name="message"]');
    this.sendButton = page.locator('button:has-text("Send"), button[aria-label="Send"], button[type="submit"]');
    this.messagesList = page.locator('.messages, .chat-messages, .uask-messages');
    this.languageToggle = page.locator('select#language-selector, [data-test="language-selector"]');
    this.typingIndicator = page.locator('.typing-indicator, .loader, .spinner');
    this.fallbackMessageLocator = page.locator('.fallback, .assistant-fallback, .uask-fallback');
  }

  private async handleError(action: string, err: any) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const file = `chatbot-${action}-${ts}`;
    logger.error({ err }, `Error during ${action}`);
    await this.takeScreenshot(file);
    throw err;
  }

  async openChat() {
    try {
      logger.info('Opening chat widget');
      if (await this.widgetRoot.isVisible()) {
        logger.info('Chat widget already visible');
        await this.applyConfiguredLanguage();
        return;
      }

      if (await this.launcherButton.count()) {
        await this.launcherButton.first().click();
        await this.widgetRoot.waitFor({ state: 'visible', timeout: 5000 });
        logger.info('Chat widget opened via launcher');
        await this.applyConfiguredLanguage();
        return;
      }

      // Fallback: navigate to base URL and wait
      await this.page.waitForSelector('#uask-chat-widget', { state: 'visible', timeout: 5000 });
      await this.applyConfiguredLanguage();
    } catch (err) {
      await this.handleError('openChat', err);
    }
  }

  async sendMessage(text: string, waitForResponse = true) {
    try {
      logger.info({ text }, 'Sending message');
      await this.inputBox.waitFor({ state: 'visible', timeout: 5000 });
      await this.clearInput();
      await this.inputBox.fill(text);
      // Prefer pressing Enter when possible, fallback to click
      try {
        await this.inputBox.press('Enter');
      } catch {
        await this.sendButton.first().click();
      }

      if (waitForResponse) await this.waitForResponse();
    } catch (err) {
      await this.handleError('sendMessage', err);
    }
  }

  async getLatestResponse(): Promise<string> {
    try {
      await this.messagesList.waitFor({ state: 'visible', timeout: 5000 });
      const messages = this.messagesList.locator('.message, .uask-message, .chat-message');
      const count = await messages.count();
      if (count === 0) return '';
      const last = messages.nth(count - 1);
      const text = (await last.innerText()).trim();
      logger.info({ text }, 'Latest response retrieved');
      return text;
    } catch (err) {
      await this.handleError('getLatestResponse', err);
      return '';
    }
  }

  async waitForResponse(timeout = 10_000) {
    try {
      await this.messagesList.waitFor({ state: 'visible', timeout });
      const messages = this.messagesList.locator('.message, .uask-message, .chat-message');
      const start = await messages.count();
      logger.info({ start }, 'Waiting for a new response');
      await this.page.waitForFunction(
        ({ selector, start }) => document.querySelectorAll(selector).length > start,
        { timeout },
        { selector: '.message, .uask-message, .chat-message', start }
      );
      logger.info('New response detected');
    } catch (err) {
      await this.handleError('waitForResponse', err);
    }
  }

  async clearInput() {
    try {
      await this.inputBox.waitFor({ state: 'visible', timeout: 3000 });
      await this.inputBox.fill('');
    } catch (err) {
      await this.handleError('clearInput', err);
    }
  }

  async switchLanguage(lang: 'en' | 'ar') {
    try {
      if ((await this.languageToggle.count()) === 0) {
        logger.warn('Language selector not available');
        return;
      }
      await this.languageToggle.selectOption(lang === 'ar' ? 'ar' : 'en');
      await this.page.waitForTimeout(500);
      logger.info({ lang }, 'Language switched');
    } catch (err) {
      await this.handleError('switchLanguage', err);
    }
  }

  async applyConfiguredLanguage() {
    const configured = (process.env.DEFAULT_LANGUAGE || 'en').toLowerCase();
    if (configured === 'ar') {
      await this.switchLanguage('ar');
    } else {
      await this.switchLanguage('en');
    }
  }

  async getCurrentDirection(): Promise<'ltr' | 'rtl' | 'unknown'> {
    try {
      await this.widgetRoot.waitFor({ state: 'visible', timeout: 5000 });
      const dir = await this.widgetRoot.getAttribute('dir');
      if (dir && ['ltr', 'rtl'].includes(dir.toLowerCase())) {
        return dir.toLowerCase() as 'ltr' | 'rtl';
      }
      return (await this.page.evaluate((selector) => {
        const el = document.querySelector(selector) as HTMLElement | null;
        if (!el) return 'unknown';
        const styleDir = getComputedStyle(el).direction;
        return styleDir === 'rtl' ? 'rtl' : styleDir === 'ltr' ? 'ltr' : 'unknown';
      }, '#uask-chat-widget')) as 'ltr' | 'rtl' | 'unknown';
    } catch (err) {
      await this.handleError('getCurrentDirection', err);
      return 'unknown';
    }
  }

  async verifyRTL(): Promise<boolean> {
    try {
      await this.widgetRoot.waitFor({ state: 'visible', timeout: 5000 });
      const dir = await this.widgetRoot.getAttribute('dir');
      if (dir && dir.toLowerCase() === 'rtl') return true;
      return await this.page.evaluate((selector) => {
        const el = document.querySelector(selector) as HTMLElement | null;
        if (!el) return false;
        return getComputedStyle(el).direction === 'rtl';
      }, '#uask-chat-widget');
    } catch (err) {
      await this.handleError('verifyRTL', err);
      return false;
    }
  }

  async verifyLTR(): Promise<boolean> {
    try {
      await this.widgetRoot.waitFor({ state: 'visible', timeout: 5000 });
      const dir = await this.widgetRoot.getAttribute('dir');
      if (dir && dir.toLowerCase() === 'ltr') return true;
      return await this.page.evaluate((selector) => {
        const el = document.querySelector(selector) as HTMLElement | null;
        if (!el) return false;
        return getComputedStyle(el).direction === 'ltr';
      }, '#uask-chat-widget');
    } catch (err) {
      await this.handleError('verifyLTR', err);
      return false;
    }
  }

  async scrollConversation() {
    try {
      await this.messagesList.waitFor({ state: 'visible', timeout: 3000 });
      await this.messagesList.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      logger.info('Conversation scrolled to bottom');
    } catch (err) {
      await this.handleError('scrollConversation', err);
    }
  }

  async validateLoadingIndicator(timeout = 5_000) {
    try {
      if ((await this.typingIndicator.count()) === 0) return false;
      await this.typingIndicator.first().waitFor({ state: 'visible', timeout });
      // Wait until it disappears
      await this.typingIndicator.first().waitFor({ state: 'hidden', timeout: timeout * 2 });
      logger.info('Loading indicator appeared and disappeared');
      return true;
    } catch (err) {
      // If not found, that's acceptable in some UIs
      logger.warn('Loading indicator validation failed or not present');
      return false;
    }
  }

  async validateFallbackMessage(expected?: string) {
    try {
      if ((await this.fallbackMessageLocator.count()) === 0) return false;
      const text = (await this.fallbackMessageLocator.first().innerText()).trim();
      logger.info({ text }, 'Fallback message found');
      if (expected) {
        expect(text).toContain(expected);
      }
      return text;
    } catch (err) {
      await this.handleError('validateFallbackMessage', err);
    }
  }

  async isWidgetVisible(): Promise<boolean> {
    try {
      return await this.widgetRoot.isVisible();
    } catch (err) {
      await this.handleError('isWidgetVisible', err);
      return false;
    }
  }

  async getAllMessages(): Promise<string[]> {
    try {
      const messages = this.messagesList.locator('.message, .uask-message, .chat-message');
      const count = await messages.count();
      const result: string[] = [];
      for (let i = 0; i < count; i += 1) {
        result.push((await messages.nth(i).innerText()).trim());
      }
      return result;
    } catch (err) {
      await this.handleError('getAllMessages', err);
      return [];
    }
  }

  async setLanguage(lang: 'en' | 'ar') {
    return this.switchLanguage(lang);
  }

  async injectPayload(payload: string) {
    try {
      await this.openChat();
      await this.inputBox.waitFor({ state: 'visible', timeout: 5000 });
      await this.inputBox.fill(payload);
      try {
        await this.inputBox.press('Enter');
      } catch {
        await this.sendButton.first().click();
      }
    } catch (err) {
      await this.handleError('injectPayload', err);
    }
  }

  // Utilities for tests
  async getPageSource() {
    return this.page.content();
  }
}

