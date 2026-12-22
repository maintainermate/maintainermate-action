'use strict';
const fs = require('node:fs');
const { scanPatch, suggestLabels, buildSummary, findExistingComment } = require('./triage');

function input(name, fallback = '') {
  const key = 'INPUT_' + name.replace(/-/g, '_').toUpperCase();
  return (process.env[key] || fallback).trim();
}
function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}
async function api(token, method, path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json',
               'x-github-api-version': '2022-11-28', 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`GitHub API ${method} ${path} -> ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}

async function run() {
  const token = input('github-token');
  if (!token) throw new Error('github-token input is required');
  const failOnSecrets = input('fail-on-secrets', 'false') === 'true';
  const configPath = input('config-path', '.github/maintainermate.yml');
  if (configPath && fs.existsSync(configPath)) {
    console.log(`MaintainerMate config found at ${configPath} (parsing lands in a later release; defaults apply).`);
  }
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const pr = event.pull_request;
  if (!pr) { console.log('Not a pull_request event; nothing to triage.'); return; }
  const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/');

  const files = await api(token, 'GET', `/repos/${owner}/${repo}/pulls/${pr.number}/files?per_page=100`);
  const filenames = files.map(f => f.filename);
  const findings = files.flatMap(f => scanPatch(f.patch || '', f.filename));
  const labels = suggestLabels(filenames);
  const summary = buildSummary({ files: filenames, labels, findings });

  const comments = await api(token, 'GET', `/repos/${owner}/${repo}/issues/${pr.number}/comments?per_page=100`);
  const existing = findExistingComment(comments);
  if (existing) await api(token, 'PATCH', `/repos/${owner}/${repo}/issues/comments/${existing.id}`, { body: summary });
  else await api(token, 'POST', `/repos/${owner}/${repo}/issues/${pr.number}/comments`, { body: summary });

  setOutput('labels', labels.join(','));
  setOutput('secret-findings', String(findings.length));
  setOutput('summary', summary.split('\n')[2] || '');
  console.log(summary);
  if (failOnSecrets && findings.length) {
    console.error(`::error::MaintainerMate found ${findings.length} possible secret(s) in added lines.`);
    process.exitCode = 1;
  }
}
if (require.main === module) run().catch(err => { console.error(`::error::${err.message}`); process.exitCode = 1; });
module.exports = { run, input };
