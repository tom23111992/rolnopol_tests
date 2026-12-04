import { appendFile, readFile } from 'node:fs/promises';

interface JsonResult {
  status: string;
  duration: number;
  retry: number;
}

interface JsonTest {
  projectName: string;
  status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
  results: JsonResult[];
}

interface JsonSpec {
  title: string;
  file: string;
  line: number;
  tests: JsonTest[];
}

interface JsonSuite {
  title: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

interface JsonReport {
  suites: JsonSuite[];
  stats: { duration: number };
}

interface Row {
  project: string;
  title: string;
  location: string;
  status: JsonTest['status'];
  duration: number;
  retries: number;
}

const STATUS = {
  expected: { icon: '✅', label: 'passed' },
  unexpected: { icon: '❌', label: 'failed' },
  flaky: { icon: '⚠️', label: 'flaky' },
  skipped: { icon: '⏭️', label: 'skipped' },
} as const;

const formatDuration = (ms: number): string =>
  ms < 1000 ? `${String(Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;

const escapeCell = (text: string): string => text.replace(/\|/g, '\\|');

function collectRows(suite: JsonSuite, titlePath: string[], rows: Row[]): void {
  const path =
    suite.title && !suite.title.endsWith('.ts') ? [...titlePath, suite.title] : titlePath;

  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      rows.push({
        project: test.projectName,
        title: [...path, spec.title].join(' › '),
        location: `${spec.file}:${String(spec.line)}`,
        status: test.status,
        duration: test.results.reduce((sum, result) => sum + result.duration, 0),
        retries: Math.max(0, test.results.length - 1),
      });
    }
  }
  for (const child of suite.suites ?? []) collectRows(child, path, rows);
}

function countByStatus(rows: Row[]): Record<JsonTest['status'], number> {
  return {
    expected: rows.filter((row) => row.status === 'expected').length,
    unexpected: rows.filter((row) => row.status === 'unexpected').length,
    flaky: rows.filter((row) => row.status === 'flaky').length,
    skipped: rows.filter((row) => row.status === 'skipped').length,
  };
}

function testTable(rows: Row[]): string[] {
  return [
    '| Status | Test | Duration | Retries | Location |',
    '| --- | --- | ---: | ---: | --- |',
    ...rows.map(
      (row) =>
        `| ${STATUS[row.status].icon} ${STATUS[row.status].label} | ${escapeCell(row.title)} | ${formatDuration(row.duration)} | ${String(row.retries)} | \`${row.location}\` |`,
    ),
  ];
}

function render(report: JsonReport, rows: Row[]): string {
  const totals = countByStatus(rows);
  const projects = [...new Set(rows.map((row) => row.project))].sort();
  const failed = rows.filter((row) => row.status === 'unexpected' || row.status === 'flaky');

  const lines = [
    '## Test results',
    '',
    Object.entries(totals)
      .map(([status, count]) => {
        const { icon, label } = STATUS[status as JsonTest['status']];
        return `${icon} **${String(count)}** ${label}`;
      })
      .join(' · ') + ` · ⏱️ ${formatDuration(report.stats.duration)} wall time`,
    '',
    '### Projects',
    '',
    '| Project | Tests | Passed | Failed | Flaky | Skipped | Test time |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...projects.map((project) => {
      const projectRows = rows.filter((row) => row.project === project);
      const counts = countByStatus(projectRows);
      const time = projectRows.reduce((sum, row) => sum + row.duration, 0);
      return `| ${project} | ${String(projectRows.length)} | ${String(counts.expected)} | ${String(counts.unexpected)} | ${String(counts.flaky)} | ${String(counts.skipped)} | ${formatDuration(time)} |`;
    }),
    '',
  ];

  if (failed.length > 0) {
    lines.push('### Failed and flaky tests', '', ...testTable(failed), '');
  }

  for (const project of projects) {
    const projectRows = rows
      .filter((row) => row.project === project)
      .sort((a, b) => a.location.localeCompare(b.location, 'en', { numeric: true }));
    lines.push(
      `<details><summary><strong>${project}</strong> – ${String(projectRows.length)} tests</summary>`,
      '',
      ...testTable(projectRows),
      '',
      '</details>',
      '',
    );
  }

  return lines.join('\n');
}

async function main(): Promise<void> {
  const [reportFile = 'results.json'] = process.argv.slice(2);
  const report = JSON.parse(await readFile(reportFile, 'utf8')) as JsonReport;
  const rows: Row[] = [];
  for (const suite of report.suites) collectRows(suite, [], rows);

  const markdown = render(report, rows);
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    await appendFile(summaryFile, `${markdown}\n`);
  } else {
    process.stdout.write(`${markdown}\n`);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
