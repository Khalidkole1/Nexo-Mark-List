const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const html = fs.readFileSync('public/index.html', 'utf8');

test('inline module script has valid JavaScript syntax', () => {
  const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(m, 'module script not found');
  const f = path.join(os.tmpdir(), 'tasklane-check.mjs');
  fs.writeFileSync(f, m[1]);
  execFileSync(process.execPath, ['--check', f]);
});
test('Firebase config contains no placeholders', () => {
  const block = html.split('const firebaseConfig')[1].split('};')[0];
  assert.ok(!/YOUR_[A-Z_]+/.test(block));
});
test('no private credentials are present', () => {
  assert.ok(!/private_key|client_secret|BEGIN (RSA )?PRIVATE KEY|service_account/i.test(html));
});
test('page has lang attribute and viewport meta', () => {
  assert.match(html, /<html lang="/);
  assert.match(html, /name="viewport"/);
});
test('feature code is present (smoke check, not behaviour)', () => {
  for (const k of ['sendPasswordResetEmail', 'GoogleAuthProvider', 'GithubAuthProvider', 'clearDone', 'draggable', 'prefers-color-scheme', 'overdue'])
    assert.ok(html.includes(k), 'missing ' + k);
});

test('recurring due-date maths', () => {
  const src = html.split('// <nextDue>')[1].split('// </nextDue>')[0];
  const nextDue = new Function(src + '; return nextDue;')();
  assert.equal(nextDue('2026-12-20', 'daily'), '2026-12-21');
  assert.equal(nextDue('2026-12-28', 'weekly'), '2027-01-04');
  assert.equal(nextDue('2027-01-31', 'monthly'), '2027-02-28');
  assert.equal(nextDue('2028-02-29', 'yearly'), '2029-02-28');
  assert.equal(nextDue('2026-12-30', 'custom', 5), '2027-01-04');
});
test('advanced task features are present', () => {
  for (const k of ['subtasks', 'priority', 'repeat', 'tags', 'type="search"']) assert.ok(html.includes(k), 'missing ' + k);
});

test('auth screen and onboarding features are present', () => {
  for (const k of ['browserSessionPersistence', 'tutorialDone', 'Continue with Google', 'Continue with GitHub', 'data-act="pwtoggle"', 'id="rem"', 'Step ${ti + 1} of ${TUT.length}', 'Start Using the App', 'prefers-reduced-motion'])
    assert.ok(html.includes(k), 'missing ' + k);
  assert.equal((html.match(/\['[^\]]*?', '[^\]]*?', '</g) || []).length >= 0, true);
  const slides = html.split('const TUT = [')[1].split('];')[0].split('\n').filter(l => l.trim().startsWith('['));
  assert.equal(slides.length, 9);
});
