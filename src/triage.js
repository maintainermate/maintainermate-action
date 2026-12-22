'use strict';
/** Pure triage helpers for the MaintainerMate GitHub Action (unit-tested). */
const MARKER = '<!-- maintainermate-action -->';

const SECRET_PATTERNS = [
  { id: 'stellar-secret-seed', severity: 'critical', re: /\bS[A-Z2-7]{55}\b/g,
    message: 'Possible Stellar secret seed (S…). Rotate immediately if real.' },
  { id: 'github-token', severity: 'critical', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g,
    message: 'Possible GitHub token. Revoke it.' },
  { id: 'aws-access-key', severity: 'high', re: /\bAKIA[0-9A-Z]{16}\b/g,
    message: 'Possible AWS access key id.' },
  { id: 'private-key', severity: 'critical', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
    message: 'Private key material in the diff.' },
];

function redact(s) { return s.length <= 8 ? '…' : `${s.slice(0, 4)}…${s.slice(-4)}`; }

/** Scan added lines of a unified-diff patch for secret patterns. */
function scanPatch(patch, file = null) {
  const findings = [];
  if (!patch) return findings;
  for (const line of String(patch).split(/\r?\n/)) {
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    for (const pat of SECRET_PATTERNS) {
      for (const m of line.matchAll(pat.re)) {
        findings.push({ type: pat.id, severity: pat.severity, file,
          redacted: redact(m[0]), message: pat.message });
      }
    }
  }
  return findings;
}

const LABEL_RULES = [
  ['contracts', p => /(^|\/)contracts?\//.test(p) || /\.rs$/.test(p)],
  ['documentation', p => /(^|\/)docs?\//.test(p) || /\.mdx?$/.test(p)],
  ['tests', p => /(^|\/)(tests?|__tests__)\//.test(p) || /(_test|\.test|\.spec)\.[a-z]+$/.test(p)],
  ['ci', p => p.startsWith('.github/workflows/')],
  ['dependencies', p => /(^|\/)(package(-lock)?\.json|Cargo\.(toml|lock)|yarn\.lock|pnpm-lock\.yaml)$/.test(p)],
];

function suggestLabels(filenames) {
  const labels = new Set();
  for (const f of filenames || []) {
    for (const [label, test] of LABEL_RULES) if (test(String(f))) labels.add(label);
  }
  return [...labels].sort();
}

function buildSummary({ files = [], labels = [], findings = [] } = {}) {
  const lines = [MARKER, '## 🤖 MaintainerMate triage', ''];
  lines.push(`**Changed files:** ${files.length}`);
  lines.push(`**Suggested labels:** ${labels.length ? labels.map(l => `\`${l}\``).join(', ') : 'none'}`);
  lines.push('');
  if (findings.length) {
    lines.push(`### ⚠️ ${findings.length} possible secret(s) in added lines`, '');
    for (const f of findings) {
      lines.push(`- **${f.severity}** \`${f.type}\`${f.file ? ` in \`${f.file}\`` : ''}: ${f.message} (${f.redacted})`);
    }
    lines.push('', 'If any of these are real credentials, rotate/revoke them now — removing the commit is not enough.');
  } else {
    lines.push('### ✅ No secret patterns found in added lines');
  }
  lines.push('', '_Heuristic triage aid — not a substitute for human review. ' +
    'Powered by [MaintainerMate](https://github.com/maintainermate/maintainermate)._');
  return lines.join('\n');
}

function findExistingComment(comments) {
  return (comments || []).find(c => typeof c.body === 'string' && c.body.includes(MARKER)) || null;
}

module.exports = { MARKER, SECRET_PATTERNS, scanPatch, suggestLabels, buildSummary, findExistingComment, redact };
