# U-Ask Chatbot QA Automation (Playwright + TypeScript)

Enterprise-grade end-to-end automation framework for the U-Ask UAE Government AI Chatbot.

Key focus areas:
- Functional UI testing (desktop + mobile)
- AI response validation and quality checks
- Security and injection testing
- Accessibility (axe-core)
- Observability: Allure reporting, screenshots, traces, videos, and logs

---

**Architecture & Folder Structure**

```
uask-qa-automation/
├─ src/
│  ├─ pages/                    # Page Object Model classes (BasePage, ChatbotPage)
│  ├─ tests/                    # Playwright tests (ui, ai, security, accessibility)
│  │  ├─ fixtures.ts            # Test fixtures and failure attachments
│  │  ├─ ui/
│  │  ├─ ai/
│  │  ├─ security/
│  │  └─ accessibility/
│  ├─ utils/                    # Helpers (testData, security payloads, logger)
│  └─ validators/               # Embedding providers and similarity utilities
├─ test-data/                    # JSON-driven test data
├─ reports/                      # Generated reports, screenshots
├─ playwright.config.ts
├─ package.json
├─ tsconfig.json
├─ .env.example
└─ .github/workflows/ci.yml
```

---

## Installation

Prerequisites:
- Node 18+
- npm

Install and prepare browsers:

```bash
npm ci
npx playwright install --with-deps
```

Create `.env` based on `.env.example` and set `UASK_BASE_URL` and optional `OPENAI_API_KEY`.

---

## Execution

Run all tests:

```bash
npm test
```

Run by requirement area:

```bash
npm run test:ui
npm run test:ai
npm run test:security
npm run test:a11y
```

Run with Allure reporting:

```bash
npm run test:report
npm run allure:generate
npm run allure:open
```

Run a subset:

```bash
npx playwright test src/tests/security
```

---

## Language Configuration

Set language in `.env` (e.g., `DEFAULT_LANGUAGE=en` or `ar`) and use `ChatbotPage.switchLanguage()` in tests.

Example:

```bash
DEFAULT_LANGUAGE=ar
```

The suite will use the configured language as the default for the first interaction, and tests can switch between English and Arabic explicitly for RTL/LTR validation.

---

## Reporting & Artifacts

- Allure reporter collects test results and attachments.
- On failures the framework automatically captures and attaches: screenshots, page source, execution time, environment variables, and logs.
- Playwright traces and videos are configured in `playwright.config.ts` and are available for failed runs.
- A lightweight HTML summary is written under `reports/` after execution for quick review.

Artifacts location: `reports/` (Allure report, screenshots, logs, HTML summary)

## Coverage Summary

The automated suite maps directly to the U-Ask case study scope:
- UI: widget loading on desktop and mobile, message sending, response rendering, input clearing, conversation scrolling, and accessibility checks
- AI validation: helpfulness, non-hallucination checks, consistency across English/Arabic, formatting validation, and loading/fallback handling
- Security: script payload sanitization and prompt-injection resistance
- Accessibility: keyboard navigation, ARIA checks, RTL/LTR verification

### Requirement coverage matrix
- Chat widget loads correctly on desktop and mobile → covered by the UI suite and Playwright desktop/mobile projects
- Message sending and response rendering → covered by the UI suite
- Multilingual support (LTR/RTL) → covered by the accessibility and UI suites
- Input clears after sending → covered by the UI suite
- Scroll and accessibility behavior → covered by the UI and accessibility suites
- Helpful and relevant AI responses → covered by the AI suite and response validator
- Hallucination and consistency checks → covered by the AI suite and response validator
- Clean formatting and loading/fallback handling → covered by the AI suite and page object helpers
- Script sanitization and prompt injection protection → covered by the security suite

A consolidated summary of the implemented scenarios is available in `reports/TestSummary.md`.

---

## CI/CD (GitHub Actions)

The CI pipeline (`.github/workflows/ci.yml`) installs dependencies, runs Playwright tests, generates Allure reports, and uploads artifacts. The workflow fails on test failures.

---

## Security & Accessibility

- Security: comprehensive payload suite (XSS, SQLi, JS injection, unicode, emoji, long messages, prompt injection). Tests assert that malicious inputs are never executed and are properly escaped.
- Accessibility: axe-core checks, keyboard navigation, focus order, ARIA checks, RTL/LTR verification, and color-contrast checks.

---

## AI Validation

The framework includes AI response validation using semantic similarity and heuristic checks:
- Response existence and minimum length
- Language detection via token analysis
- No raw HTML or unescaped script content
- Repetition and malformed formatting detection
- Prompt leakage detection
- Semantic similarity scoring with OpenAI or local TF-IDF fallback
- Relevance checks against expected response criteria

This supports robust validation for chatbot responses while preserving the core Playwright automation flow.

---

## Logs & Observability

- Structured logs via `pino` captured during test execution.
- Per-test execution time and environment info included in reports.

---

## Future Improvements

- GPU-backed embedding/NLI for faster CI runs
- Dashboarding for AI quality metrics (hallucination rate, similarity trends)
- Integrate DAST/SAST tools for nightly security scans

---

For details, see `src/` for tests, pages, validators, and utilities.
