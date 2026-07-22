const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function runDeepEval(payload) {
  const tempPath = path.resolve(__dirname, '..', 'reports', 'deepeval-payload.json');
  fs.mkdirSync(path.dirname(tempPath), { recursive: true });
  fs.writeFileSync(tempPath, JSON.stringify(payload), 'utf8');

  const pythonExe = 'c:/workspace/uask-qa-automation/.venv/Scripts/python.exe';
  const scriptPath = path.resolve(__dirname, 'run_deepeval.py');
  const output = execFileSync(pythonExe, [scriptPath], {
    env: { ...process.env, DEEPEVAL_PAYLOAD: tempPath },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return JSON.parse(output);
}

module.exports = { runDeepEval };
