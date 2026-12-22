'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scanPatch, suggestLabels, buildSummary, findExistingComment, MARKER } = require('../src/triage');

test('scanPatch flags Stellar seed + GitHub token in added lines only', () => {
  const patch = [' context', '+const k = "S' + 'A'.repeat(55) + '";',
    '-const old = "ghp_' + 'x'.repeat(40) + '";',
    '+const t = "ghp_' + 'y'.repeat(40) + '";'].join('\n');
  const f = scanPatch(patch, 'src/a.js');
  assert.deepEqual(f.map(x => x.type).sort(), ['github-token', 'stellar-secret-seed']);
  assert.ok(f.every(x => x.file === 'src/a.js'));
  assert.ok(!JSON.stringify(f).includes('y'.repeat(40)));
});
test('scanPatch handles missing patch', () => assert.deepEqual(scanPatch(null), []));
test('suggestLabels maps paths to labels', () => {
  assert.deepEqual(
    suggestLabels(['contracts/vault/src/lib.rs', 'docs/x.md', '.github/workflows/ci.yml', 'package.json', 'src/app.test.js']),
    ['ci', 'contracts', 'dependencies', 'documentation', 'tests']);
});
test('buildSummary includes marker, labels, findings; clean case says so', () => {
  const dirty = buildSummary({ files: ['a.js'], labels: ['contracts'],
    findings: [{ type: 'stellar-secret-seed', severity: 'critical', file: 'a.js', redacted: 'SAAA…AAAA', message: 'Rotate.' }] });
  assert.ok(dirty.includes(MARKER) && dirty.includes('`contracts`') && dirty.includes('rotate/revoke'));
  assert.ok(buildSummary({ files: [], labels: [], findings: [] }).includes('No secret patterns'));
});
test('findExistingComment matches the marker comment', () => {
  assert.equal(findExistingComment([{ id: 1, body: 'hi' }, { id: 2, body: MARKER + ' x' }]).id, 2);
  assert.equal(findExistingComment([]), null);
});
