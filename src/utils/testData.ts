import fs from 'fs';
import path from 'path';

export function loadTestData(file = 'test-data/test-data.json') {
  const p = path.resolve(process.cwd(), file);
  const raw = fs.readFileSync(p, 'utf-8');
  return JSON.parse(raw);
}
