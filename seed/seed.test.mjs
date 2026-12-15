// node --test: the seed's safety properties (globalhost P1-10).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { STORIES, YT_VIDEOS } from './fixtures.mjs';
import { assertDevProject, isExternalAccountFile, plan, withoutExternalAccountFile } from './seed-dev.mjs';

test('refuses any project that is not a -dev project', () => {
  for (const id of ['numu-know', 'numu-know-prod', 'numu-know-dev-x', '', undefined, 'dev']) {
    assert.throws(() => assertDevProject(id), /must end in "-dev"/, String(id));
  }
  assert.doesNotThrow(() => assertDevProject('numu-know-dev'));
});

test('reads nothing from Firestore: every write comes from the fixtures', () => {
  for (const file of ['./seed-dev.mjs', './fixtures.mjs']) {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8');
    for (const read of ['.get(', 'getDoc', 'getDocs', '.listDocuments(', '.listCollections(', '.where(', '.stream(', 'onSnapshot', 'getAll(', 'runTransaction', 'collectionGroup']) {
      assert.ok(!src.includes(read), `${file} must not read Firestore (${read})`);
    }
    // One app, for the checked project id; the production id never appears.
    assert.equal(src.split('initializeApp(').length - 1, file === './seed-dev.mjs' ? 1 : 0, `${file}: initializeApp calls`);
    assert.ok(!/['"`]numu-know['"`]/.test(src), `${file} must not name the production project`);
  }
  const paths = plan().map(([p]) => p);
  assert.deepEqual(paths.filter((p) => p.startsWith('documents/')), STORIES.live.map((s) => `documents/${s.title}`));
  assert.equal(paths.filter((p) => p.startsWith('ytvids/')).length, YT_VIDEOS.length);
  assert.ok(paths.every((p) => /^(documents|drafts|allDocuments|ytvids)\//.test(p)), 'only fixture collections');
});

test('fixtures match the shapes the app reads', () => {
  for (const s of [...STORIES.live, ...STORIES.drafts]) {
    assert.ok(!s.title.includes('/'), 'Firestore ids cannot contain /');
    for (const el of s.data) assert.ok('block' in el || (Array.isArray(el.words) && typeof el.translation === 'string'));
  }
  for (const v of YT_VIDEOS) assert.match(v.id, /^[A-Za-z0-9_-]{11}$/, 'Learn only lists valid YouTube ids');
});

test('hides only a workload identity federation credentials file from firebase-admin, and only while creating the app', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seed-creds-'));
  const external = join(dir, 'external.json');
  const key = join(dir, 'key.json');
  writeFileSync(external, JSON.stringify({ type: 'external_account' }));
  writeFileSync(key, JSON.stringify({ type: 'service_account' }));
  const saved = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  try {
    assert.equal(isExternalAccountFile(external), true);
    for (const other of [key, join(dir, 'missing.json'), '', undefined]) assert.equal(isExternalAccountFile(other), false, String(other));

    process.env.GOOGLE_APPLICATION_CREDENTIALS = external;
    assert.equal(withoutExternalAccountFile(true, () => process.env.GOOGLE_APPLICATION_CREDENTIALS), undefined);
    assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, external, 'restored for Firestore and Storage');
    assert.throws(() => withoutExternalAccountFile(true, () => { throw new Error('boom'); }), /boom/);
    assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, external, 'restored after a failure too');
    // Firebase Auth would get no credential: refuse to seed users rather than fail halfway.
    assert.throws(() => withoutExternalAccountFile(false, () => 1), /--skip-users/);

    process.env.GOOGLE_APPLICATION_CREDENTIALS = key;
    assert.equal(withoutExternalAccountFile(false, () => process.env.GOOGLE_APPLICATION_CREDENTIALS), key);
  } finally {
    if (saved === undefined) delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    else process.env.GOOGLE_APPLICATION_CREDENTIALS = saved;
    rmSync(dir, { recursive: true, force: true });
  }
});
