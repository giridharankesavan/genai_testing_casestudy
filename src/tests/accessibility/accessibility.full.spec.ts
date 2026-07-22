import { test, expect } from '../fixtures';
import AxeBuilder from '@axe-core/playwright';
import { ChatbotPage } from '../../pages/ChatbotPage';

test.describe('Accessibility - Keyboard, ARIA, Focus, Contrast, RTL/LTR', () => {
  test.beforeEach(async ({ page }) => {});

  test('Widget has no axe violations', async ({ page }) => {
    const chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();
    const results = await new AxeBuilder({ page }).include('#uask-chat-widget').analyze();
    expect(results.violations.length).toBe(0);
  });

  test('Keyboard navigation and focus order', async ({ page }) => {
    const chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();

    // Press Tab several times and ensure focus moves
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
    }
    // Check that some element in widget has focus
    const active = await page.evaluate(() => document.activeElement?.closest('#uask-chat-widget') !== null);
    expect(active).toBeTruthy();
  });

  test('ARIA labels and roles exist for input and send button', async ({ page }) => {
    const chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();
    const inputAria = await chat.inputBox.getAttribute('aria-label');
    const sendAria = await chat.sendButton.getAttribute('aria-label');
    expect(inputAria || '').not.toBe('');
    expect(sendAria || '').not.toBe('');
  });

  test('Verify RTL and LTR support toggles correctly', async ({ page }) => {
    const chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();

    await chat.switchLanguage('ar');
    const rtlDirection = await chat.getCurrentDirection();
    expect(rtlDirection).toBe('rtl');

    await chat.switchLanguage('en');
    const ltrDirection = await chat.getCurrentDirection();
    expect(ltrDirection).toBe('ltr');
  });
});
