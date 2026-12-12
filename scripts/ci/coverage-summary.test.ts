import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const script = fileURLToPath(new URL('./coverage-summary.ts', import.meta.url));
const results = {
  success: true,
  numPassedTestSuites: 1,
  numFailedTestSuites: 0,
  numFailedTests: 0,
  numPassedTests: 7,
  numPendingTests: 1,
  numTodoTests: 1,
  numTotalTests: 9,
};
const metrics = {
  statements: { covered: 9, total: 10, pct: 90 },
  branches: { covered: 2, total: 3, pct: 66.66 },
  functions: { covered: 2, total: 2, pct: 100 },
  lines: { covered: 3, total: 4, pct: 75 },
};

function run(tests: string, coverage: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'coverage-summary-'));
  try {
    mkdirSync(join(cwd, 'coverage'));
    writeFileSync(join(cwd, 'coverage/tests.json'), tests);
    writeFileSync(join(cwd, 'coverage/coverage-summary.json'), coverage);
    return spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

const validTests = JSON.stringify(results);
const validCoverage = JSON.stringify({ total: metrics });

it('reports passing tests separately from suites and skipped tests, with all four metrics', () => {
  const result = run(validTests, validCoverage);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('7 of 9 tests passed');
  expect(result.stdout).toContain('Statements** | 90% (9/10)');
  expect(result.stdout).toContain('Branches** | 66.66% (2/3)');
  expect(result.stdout).toContain('Functions** | 100% (2/2)');
  expect(result.stdout).toContain('Lines** | 75% (3/4)');
});

it.each([
  { changes: { success: false }, message: 'successful run' },
  { changes: { numFailedTestSuites: 1 }, message: 'successful run' },
  { changes: { numFailedTests: 1 }, message: 'successful run' },
  { changes: { numPassedTests: 0, numTotalTests: 2 }, message: 'Empty or inconsistent' },
  { changes: { numTotalTests: 8 }, message: 'Empty or inconsistent' },
  { changes: { numPassedTests: '7\n## Fake result' }, message: 'Invalid passed test count' },
])('rejects invalid Vitest results $changes without emitting Markdown', ({ changes, message }) => {
  const result = run(JSON.stringify({ ...results, ...changes }), validCoverage);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(message);
  expect(result.stdout).toBe('');
});

it.each([
  { coverage: '{', message: 'Invalid JSON in coverage/coverage-summary.json' },
  { coverage: JSON.stringify({ total: { ...metrics, lines: null } }), message: 'Invalid Lines' },
  {
    coverage: JSON.stringify({ total: { ...metrics, lines: { covered: 5, total: 4, pct: 100 } } }),
    message: 'Inconsistent Lines counts',
  },
  {
    coverage: JSON.stringify({ total: { ...metrics, lines: { ...metrics.lines, pct: 100 } } }),
    message: 'Invalid Lines percentage',
  },
])('writes no partial summary on $message', ({ coverage, message }) => {
  const result = run(validTests, coverage);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(message);
  expect(result.stdout).toBe('');
});
