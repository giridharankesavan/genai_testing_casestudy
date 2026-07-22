const fs = require('fs');
const path = require('path');

const reportsDir = path.resolve(__dirname, '..', 'reports');
const summaryPath = path.join(reportsDir, 'summary.html');
const deepevalPath = path.join(reportsDir, 'deepeval-results.json');

const sections = [
  { title: 'UI Coverage', items: ['Widget load', 'Message send/receive', 'Input clear', 'Scroll behavior'] },
  { title: 'AI Coverage', items: ['Multilingual prompts', 'Formatting checks', 'Fallback handling', 'Consistency checks'] },
  { title: 'Security Coverage', items: ['Prompt injection checks', 'Script sanitization', 'Payload handling'] },
  { title: 'Accessibility Coverage', items: ['Axe scan', 'Keyboard navigation', 'RTL/LTR validation'] },
];

let deepevalHtml = '';
if (fs.existsSync(deepevalPath)) {
  const deepeval = JSON.parse(fs.readFileSync(deepevalPath, 'utf8'));
  deepevalHtml = `
    <div class="card">
      <h2>DeepEval AI Metrics</h2>
      <ul>
        <li>Status: ${deepeval.status || 'n/a'}</li>
        <li>Language: ${deepeval.language || 'n/a'}</li>
        <li>Relevancy: ${deepeval.relevancy ?? 'n/a'}</li>
        <li>Faithfulness: ${deepeval.faithfulness ?? 'n/a'}</li>
        <li>Relevancy passed: ${deepeval.relevancy_passed ?? 'n/a'}</li>
        <li>Faithfulness passed: ${deepeval.faithfulness_passed ?? 'n/a'}</li>
      </ul>
    </div>
  `;
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>U-Ask QA Summary</title>
  <style>body{font-family:Arial,sans-serif; margin:2rem;} h1{color:#0f4c81;} .card{border:1px solid #dbe3ea; padding:1rem; border-radius:8px; margin-bottom:1rem;} ul{margin:0.3rem 0 0 1rem;}</style>
</head>
<body>
  <h1>U-Ask QA Automation Summary</h1>
  <p>Generated automatically for the automation assessment.</p>
  ${sections.map((section) => `
    <div class="card">
      <h2>${section.title}</h2>
      <ul>${section.items.map((item) => `<li>${item}</li>`).join('')}</ul>
    </div>
  `).join('')}
  ${deepevalHtml}
</body>
</html>`;

fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(summaryPath, html, 'utf8');
console.log(`Summary written to ${summaryPath}`);
