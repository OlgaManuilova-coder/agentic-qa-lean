// © 2026 Olga Manuilova — Agentic QA Framework (lean edition). Apache License 2.0: keep this notice and the NOTICE file in all copies. https://github.com/OlgaManuilova-coder/agentic-qa-lean
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decide } from '../../.claude/hooks/enforce-real-user.mjs';

test('real-user hook allows read-only measurement', () => {
  assert.equal(decide({ function: '() => document.querySelector("img").naturalWidth' }).allow, true);
  assert.equal(decide({ function: '() => el.getBoundingClientRect()' }).allow, true);
});

test('real-user hook blocks forcing the UI', () => {
  assert.equal(decide({ function: '() => document.querySelector("#finish").click()' }).allow, false);
  assert.equal(decide({ function: '() => { btn.removeAttribute("disabled") }' }).allow, false);
  assert.equal(decide({ function: '() => fetch("/x")' }).allow, false);
});

test('real-user hook honours a reviewed @allow-eval exception', () => {
  assert.equal(decide({ function: '/* @allow-eval: GA4 dataLayer has no UI */ () => window.dataLayer' }).allow, true);
});

test('real-user hook fails closed on input it cannot read (blocks, never allows or crashes)', () => {
  const hook = fileURLToPath(new URL('../../.claude/hooks/enforce-real-user.mjs', import.meta.url));
  const run = (stdin) => spawnSync(process.execPath, [hook], { input: stdin, encoding: 'utf8' }).status;
  for (const stdin of ['', '{not json', '[]', '42', 'null', '{}', '{"tool_input":null}', '{"tool_input":"x"}', '{"tool_input":[1]}'])
    assert.equal(run(stdin), 2, JSON.stringify(stdin));
  assert.equal(run(JSON.stringify({ tool_input: { function: '() => el.getBoundingClientRect()' } })), 0, 'a readable read-only call is still allowed');
});
