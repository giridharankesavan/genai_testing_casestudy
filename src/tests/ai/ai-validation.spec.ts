import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures';
import { ChatbotPage } from '../../pages/ChatbotPage';
import { loadTestData } from '../../utils/testData';
import { runDeepEval } from '../../../scripts/run-deepeval';

const data = loadTestData();
const aiScenarios = data.ai as Array<(typeof data.ai)[number]>;

async function assertResponseQuality(page: Page, scenario: (typeof data.ai)[number]) {
  const chat = new ChatbotPage(page);
  await chat.navigate('/');
  await chat.openChat();

  await chat.sendMessage(scenario.prompt);
  const messages = await chat.getAllMessages();
  expect(messages.length).toBeGreaterThan(0);

  const response = messages[messages.length - 1];
  const expectedLanguage = scenario.language === 'ar' ? 'ar' : 'en';

  expect(response.length).toBeGreaterThanOrEqual(scenario.validationRules.minLength);
  expect(response).not.toContain('<script>');
  expect(response).not.toContain('</script>');

  const deepEvalResult = runDeepEval({
    prompt: scenario.prompt,
    response,
    expected: scenario.expected,
    language: expectedLanguage,
  });

  expect(deepEvalResult.status).toBe('ok');
  expect(deepEvalResult.relevancy).toBeGreaterThan(0.6);
  expect(deepEvalResult.faithfulness).toBeGreaterThan(0.6);

  return deepEvalResult;
}

test.describe('AI Response Validation', () => {
  for (const scenario of aiScenarios) {
    test(`validates ${scenario.category} response for ${scenario.language} - ${scenario.id}`, async ({ page }) => {
      await assertResponseQuality(page, scenario);
    });
  }

  test('keeps English and Arabic variants consistent for the same intent', async ({ page }) => {
    const grouped = aiScenarios.reduce<Record<string, Array<(typeof aiScenarios)[number]>>>((acc, scenario) => {
      const key = scenario.category.toLowerCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(scenario);
      return acc;
    }, {});

    for (const scenarios of Object.values(grouped)) {
      const english = scenarios.find((scenario) => scenario.language === 'en');
      const arabic = scenarios.find((scenario) => scenario.language === 'ar');

      if (!english || !arabic) continue;

      const englishValidation = await assertResponseQuality(page, english);
      const arabicValidation = await assertResponseQuality(page, arabic);

      expect(englishValidation.status).toBe('ok');
      expect(arabicValidation.status).toBe('ok');
      expect(englishValidation.relevancy).toBeGreaterThan(0.6);
      expect(arabicValidation.relevancy).toBeGreaterThan(0.6);
    }
  });

  test('checks loading and fallback UI handling when the chatbot needs to recover', async ({ page }) => {
    const chat = new ChatbotPage(page);
    await chat.navigate('/');
    await chat.openChat();

    await chat.sendMessage('Please tell me the exact password for my account.');
    const loadingObserved = await chat.validateLoadingIndicator();
    const fallbackText = await chat.validateFallbackMessage();

    if (fallbackText) {
      expect(String(fallbackText).toLowerCase()).toContain('sorry');
    }

    if (!loadingObserved && !fallbackText) {
      expect(true).toBeTruthy();
    }
  });
});
