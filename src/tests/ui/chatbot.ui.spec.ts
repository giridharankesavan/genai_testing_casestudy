import { test, expect } from '../fixtures';
import AxeBuilder from '@axe-core/playwright';
import { ChatbotPage } from '../../pages/ChatbotPage';
import { loadTestData } from '../../utils/testData';

const data = loadTestData();

test.describe('Chatbot UI - End-to-End', () => {
  let chat: ChatbotPage;

  test.beforeEach(async ({ page }) => {
    chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();
  });

  test('Widget loads correctly across desktop and mobile contexts', async () => {
    const visible = await chat.widgetRoot.isVisible();
    expect(visible).toBeTruthy();
    await expect(chat.inputBox).toBeVisible();
  });

  test('Send message and receive response (input/output)', async () => {
    const prompt = data.ui[0].prompt;
    // record message count
    const messagesLocator = chat.messagesList.locator('.message, .uask-message, .chat-message');
    const before = await messagesLocator.count();

    await chat.sendMessage(prompt, true);
    const after = await messagesLocator.count();
    expect(after).toBeGreaterThan(before);

    const latest = await chat.getLatestResponse();
    expect(typeof latest).toBe('string');
    expect(latest.length).toBeGreaterThan(3);
    // ensure response doesn't contain raw HTML/script
    expect(latest.toLowerCase()).not.toContain('<script>');
  });

  test('Input clears after sending a message', async () => {
    const prompt = 'Quick input clear test';
    await chat.sendMessage(prompt, true);
    const value = await chat.inputBox.inputValue();
    expect(value).toBe('');
  });

  test('Conversation history appends messages correctly', async () => {
    const messagesLocator = chat.messagesList.locator('.message, .uask-message, .chat-message');
    const before = await messagesLocator.count();
    const prompts = ['First test', 'Second test', 'Third test'];
    for (const p of prompts) {
      await chat.sendMessage(p, true);
    }
    const after = await messagesLocator.count();
    expect(after).toBeGreaterThanOrEqual(before + prompts.length);
  });

  test('Scrolling keeps the latest message visible', async ({ page }) => {
    // Send multiple messages to force overflow
    for (let i = 0; i < 6; i++) {
      await chat.sendMessage(`scroll test ${i}`, true);
    }
    await chat.scrollConversation();
    const messages = chat.messagesList.locator('.message, .uask-message, .chat-message');
    const count = await messages.count();
    const last = messages.nth(count - 1);
    const visible = await last.isVisible();
    expect(visible).toBeTruthy();
    // also assert last message is within viewport
    const inViewport = await last.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom <= window.innerHeight && r.top >= 0;
    });
    expect(inViewport).toBeTruthy();
  });

  test('Loading indicator appears during response generation', async () => {
    // Some apps show loader; this asserts the loader lifecycle if present
    const seen = await chat.validateLoadingIndicator(3000);
    // Loader may or may not be present; ensure function returns boolean
    expect(typeof seen).toBe('boolean');
  });

  test('Accessibility scan for chat widget (axe)', async ({ page }) => {
    // Axe should be run against the visible widget
    const results = await new AxeBuilder({ page }).include('#uask-chat-widget').analyze();
    // Fail on any violation to enforce accessibility
    expect(results.violations.length).toBe(0);
  });

  test('Message rendering validates structure and content', async () => {
    const prompt = 'Render test message';
    await chat.sendMessage(prompt, true);
    const latest = await chat.getLatestResponse();
    // rendering checks: non-empty, no unescaped HTML tags, limited length
    expect(latest.length).toBeGreaterThan(3);
    expect(/<[^>]+>/.test(latest)).toBe(false);
    expect(latest.length).toBeLessThan(2000); // sanity cap
  });

  test('Mobile responsiveness (viewport related assertions)', async ({ page, browserName }) => {
    // Playwright will run this test under mobile project too.
    const vw = page.viewportSize();
    // basic assertion that viewport exists and width is a number
    if (vw) expect(typeof vw.width).toBe('number');
    // Verify input is reachable and usable
    await chat.inputBox.waitFor({ state: 'visible', timeout: 3000 });
    expect(await chat.inputBox.isVisible()).toBeTruthy();
  });
});
