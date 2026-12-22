const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  clearLegacyPassword, saveDemoProfile, validateLogin, validateRegistration
} = require('../app/components/demoProfile');

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  const calls = [];
  return {
    values, calls,
    async removeItem(key) { calls.push(['remove', key]); values.delete(key); },
    async setItem(key, value) { calls.push(['set', key, value]); values.set(key, value); }
  };
}

test('removes a password saved by the old demo', async () => {
  const storage = memoryStorage({ password: 'legacy', email: 'demo' });
  await clearLegacyPassword(storage);
  assert.equal(storage.values.has('password'), false);
  assert.equal(storage.values.get('email'), 'demo');
});

test('allows only demo profile fields even if a caller provides extra secrets', async () => {
  const storage = memoryStorage({ password: 'old' });
  await saveDemoProfile(storage, {
    email: ' demo@example.test ', name: ' Demo ', password: 'new', token: 'secret'
  });
  assert.deepEqual(storage.calls, [
    ['remove', 'password'], ['set', 'email', 'demo@example.test'], ['set', 'name', 'Demo']
  ]);
  assert.equal(storage.values.has('password'), false);
  assert.equal(storage.values.has('token'), false);
});

test('login updates email without erasing a demo name', async () => {
  const storage = memoryStorage({ name: 'Demo' });
  await saveDemoProfile(storage, { email: 'other@example.test' });
  assert.equal(storage.values.get('name'), 'Demo');
  assert.equal(storage.values.get('email'), 'other@example.test');
});

test('storage cleanup failure is surfaced rather than silently persisting new data', async () => {
  const storage = memoryStorage();
  storage.removeItem = async () => { throw new Error('storage unavailable'); };
  await assert.rejects(saveDemoProfile(storage, { email: 'demo' }), /storage unavailable/);
  assert.deepEqual(storage.calls, []);
});

test('validates required fields and password confirmation without saving credentials', () => {
  assert.ok(validateLogin('', 'demo'));
  assert.ok(validateLogin('demo', ''));
  assert.equal(validateLogin('demo', 'demo'), null);
  assert.ok(validateRegistration('', 'demo', 'x', 'x'));
  assert.ok(validateRegistration('demo', 'demo', 'x', 'y'));
  assert.equal(validateRegistration('demo', 'demo', 'x', 'x'), null);
});

test('the form sources do not log or persist passwords and confirmation binds to its own state', () => {
  const root = path.join(__dirname, '../app/components');
  for (const name of ['Login.js', 'Register.js']) {
    const source = fs.readFileSync(path.join(root, name), 'utf8');
    assert.doesNotMatch(source, /console\.log\(/);
    assert.doesNotMatch(source, /setItem\(["']password["']/);
    assert.match(source, /saveDemoProfile\(AsyncStorage, \{ email(?:, name)? \}\)/);
  }
  const register = fs.readFileSync(path.join(root, 'Register.js'), 'utf8');
  assert.match(register, /value=\{this\.state\.password_confirmation\}/);
});
