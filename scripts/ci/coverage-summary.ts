import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function record(value: unknown, name: string): Record<string, unknown> {
  assert(value && typeof value === 'object' && !Array.isArray(value), `Invalid ${name}`);
  return value as Record<string, unknown>;
}

function readReport(path: string) {
  const text = readFileSync(path, 'utf8');
  let report: unknown;
  try {
    report = JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON in ${path}`);
  }
  return record(report, path);
}

function count(value: unknown, name: string): number {
  assert(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0, `Invalid ${name}`);
  return value;
}

const tests = readReport('coverage/tests.json');
assert(
  tests.success === true && tests.numFailedTests === 0 && tests.numFailedTestSuites === 0,
  'Vitest did not report a successful run'
);
const passed = count(tests.numPassedTests, 'passed test count');
const total = count(tests.numTotalTests, 'total test count');
const pending = count(tests.numPendingTests, 'pending test count');
const todo = count(tests.numTodoTests, 'todo test count');
assert(passed > 0 && passed + pending + todo === total, 'Empty or inconsistent test results');

const coverage = record(readReport('coverage/coverage-summary.json').total, 'coverage totals');
const rows = Object.entries({
  statements: 'Statements',
  branches: 'Branches',
  functions: 'Functions',
  lines: 'Lines',
}).map(([key, label]) => {
  const metric = record(coverage[key], label);
  const covered = count(metric.covered, `${label} covered`);
  const items = count(metric.total, `${label} total`);
  const { pct } = metric;
  assert(covered <= items, `Inconsistent ${label} counts`);
  // Istanbul truncates non-empty percentages to two decimal places.
  const expected = items === 0 ? 100 : (covered / items) * 100;
  assert(
    typeof pct === 'number' && pct >= 0 && pct <= 100 && Math.abs(pct - expected) < 0.01,
    `Invalid ${label} percentage`
  );
  return `| **${label}** | ${pct}% (${covered}/${items}) |`;
});

// Emit only after both reports have passed validation.
console.log(
  [
    '## Test Coverage Report',
    '',
    `**${passed} of ${total} tests passed** (${pending} pending, ${todo} todo)`,
    '',
    '| Metric | Coverage |',
    '|--------|----------|',
    ...rows,
  ].join('\n')
);
