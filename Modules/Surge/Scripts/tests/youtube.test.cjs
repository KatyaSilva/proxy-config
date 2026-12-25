const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

const script = new vm.Script(fs.readFileSync(path.resolve(__dirname, '../YouTube/response.js'), 'utf8'));
function run(endpoint, body, captionLang = 'zh-Hans') {
  const results = [], logs = [];
  script.runInNewContext({
    $request: { url: 'https://youtubei.googleapis.com/youtubei/v1/' + endpoint, headers: { 'User-Agent': 'YouTube' } },
    $response: { status: 200, body: Uint8Array.from(body) },
    $argument: JSON.stringify({ captionLang, blockShorts: false, blockUpload: false, blockImmersive: false, debug: false }),
    $done: value => results.push(value),
    $persistentStore: { read: () => null, write: () => false },
    console: { log: value => logs.push(String(value)) },
    TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, DataView, TypeError,
  }, { timeout: 1000 });
  assert.equal(results.length, 1);
  return { result: results[0], logs };
}

test('YouTube ignores opaque layout text in browse, next and search without changing the response', () => {
  for (const [name, tag] of [['browse', 74], ['next', 66], ['search', 34]]) {
    for (const last of [110, 255]) {
      const eml = [tag, 24, 146, 201, 206, 201, 4, 18, 186, 251, 210, 146, 5, 12, 18, 10, 194, 134, 165, 187, 5, 4, 10, 2, 101, last];
      const { logs, result } = run(name, eml);
      assert.deepEqual(logs, [], name + ': ' + logs);
      assert.equal(result.body, undefined);
    }
  }
});

test('YouTube removes ad placements even if a parameter contains non-UTF-8 bytes', () => {
  const clean = run('player', [18, 0]);
  assert.ok(clean.result.body?.length);
  for (const last of [110, 255]) {
    const placement = [18, 0, 58, 10, 242, 219, 196, 195, 2, 4, 34, 2, 101, last];
    const { logs, result } = run('player', placement);
    assert.deepEqual(logs, []);
    assert.deepEqual(result.body, clean.result.body);
  }
});

test('YouTube preserves original opaque caption bytes across a player rewrite', () => {
  for (const mode of ['off', 'zh-Hans']) {
    for (const last of [110, 255]) {
      const language = [34, 2, 101, last];
      const track = [18, 0, 82, 12, 138, 224, 245, 196, 1, 6, 10, 4, ...language];
      const { logs, result } = run('player', track, mode);
      assert.deepEqual(logs, []);
      assert.ok(Buffer.from(result.body).includes(Buffer.from(language)));
    }
  }
});

test('YouTube still reports malformed protobuf and passes it through once', () => {
  const { result, logs } = run('browse', [10, 7, 1]);
  assert.equal(result.body, undefined);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /illegal tag|EOF/);
});

test('Surge loads the local YouTube response adapter and keeps both upstream request handlers', () => {
  const mod = fs.readFileSync(path.resolve(__dirname, '../../YouTube_remove_ads.sgmodule'), 'utf8');
  const scripts = mod.split('\n').filter(line => line.startsWith('YouTube_remove_ads_'));
  const responses = scripts.filter(line => line.includes('type=http-response'));
  assert.equal(responses.length, 1);
  assert.ok(responses[0].includes('script-path=https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Scripts/YouTube/response.js,'));
  assert.ok(responses[0].includes('binary-body-mode=true'));
  assert.equal(scripts.filter(line => line.includes('type=http-request') &&
    line.includes('script-path=https://raw.githubusercontent.com/Maasea/sgmodule/master/Script/Youtube/youtube.request.js,')).length, 2);
});
