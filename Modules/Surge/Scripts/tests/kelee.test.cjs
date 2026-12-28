const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let api;
before(async () => { api = await import('../../Tools/kelee.mjs'); });

const hub = 'https://hub.kelee.one';
const url = hub + '/plugins/new/HP.lpx';
const js = hub + '/plugins/js/v2/HP.js';
const code = 'const b = $response.body; $done({body:b});';
const plugin = ref => '#!name=虎扑去广告\n#!date=2026-10-02\n[Script]\nresponse if true then script("' + ref + '")';
const app = { id: 'HUPU', name: '虎扑去广告' };

test('the KeLee baseline covers both standalone adapters and the remaining collection', () => {
  const root = path.join(__dirname, '../..');
  const collection = ['Hupu_remove_ads', 'JD_remove_ads', 'PinDuoDuo_remove_ads', 'RedPaper_remove_ads', 'Soul_remove_ads', 'Weibo_remove_ads']
    .map(name => fs.readFileSync(path.join(root, name + '.sgmodule'), 'utf8')).join('\n');
  const files = new Set([...collection.matchAll(/script-path=[^,\s]+\/Scripts\/Apps\/(\w+_remove_ads\.js)/g)]
    .map(m => m[1]));
  const { apps } = JSON.parse(fs.readFileSync(path.join(root, 'Tools/kelee-baseline.json'), 'utf8'));
  assert.deepEqual([...files].sort(), ['HUPU', 'JD', 'PinDuoDuo', 'RedPaper', 'Soul', 'Weibo'].map(name => name + '_remove_ads.js'));
  assert.equal(files.size, apps.length);
  for (const entry of apps) {
    assert.ok(files.delete(entry.id + '_remove_ads.js'));
    for (const hash of [entry.sha, entry.rules]) assert.match(hash, /^[a-f0-9]{64}$/);
  }
});

test('browser transport can return data on either stream, but never accepts truncated JSON', () => {
  const data = { status: 200, mime: 'text/plain', text: code };
  const line = 'KELEE-REPLY ' + JSON.stringify(data);
  assert.deepEqual(api.parseBrowserReply('info\n' + line, ''), data);
  assert.deepEqual(api.parseBrowserReply('', line + '\n'), data);
  assert.throws(() => api.parseBrowserReply('', line.slice(0, -1)));
});

test('a manual export uses its own comparison history and cannot be mistaken for an online check', t => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'kelee-import-'));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const p = path.join(work, 'HUPU_remove_ads.js');
  const item = { ...app, sha: api.digest(code) };
  assert.equal(api.readExport(item, work, work), undefined);
  fs.writeFileSync(p, code);
  const r = api.readExport(item, work, work);
  assert.ok(r.file.includes(path.join('HUPU', 'import')));
  assert.equal(r.sha, item.sha);
  fs.writeFileSync(p, '<html>plugin center</html>');
  assert.ok(api.readExport(item, work, work).error);
  assert.equal(fs.readFileSync(r.file, 'utf8'), code);
  assert.ok(!fs.existsSync(path.join(work, 'HUPU', 'current')));
});

test('discovers renamed plugins and changed script paths without using the date', () => {
  const row = { name: app.name, url: 'loon://import?plugin=' + encodeURIComponent(url) };
  assert.equal(api.discover([row], app), url);
  assert.throws(() => api.discover([row, row], app));
  assert.throws(() => api.discover([{ name: app.name, url: 'https://untrusted.example/x.lpx' }], app));
  const original = api.parsePlugin(plugin(js), app);
  const moved = api.parsePlugin(plugin(js + '?v=2'), app);
  assert.equal(moved.url, js + '?v=2');
  assert.equal(moved.rules, original.rules);
  assert.notEqual(api.parsePlugin(plugin(js).replace('true', 'false'), app).rules, original.rules);
  assert.throws(() => api.parsePlugin(plugin(js).replace('虎扑', '别的'), app));
  assert.throws(() => api.parsePlugin(plugin(js) + '\nresponse if true then script("https://hub.kelee.one/plugin2.js")', app));
});

test('no HTML, credentials, local destinations, server errors or malformed scripts', () => {
  for (const x of ['http://hub.kelee.one/x', 'https://hub.kelee.one.example.org/x',
    'https://user:pass@hub.kelee.one/x', 'https://127.0.0.1/x', 'file:///tmp/x']) {
    assert.throws(() => api.checkURL(x));
  }
  for (const text of ['<html>$done({})</html>', '{"error":"attestation_required"}', '$done(', '']) {
    assert.throws(() => api.validateJS(text));
  }
  assert.throws(() => api.checkReply({ status: 200, mime: 'text/html', text: code }));
  assert.throws(() => api.checkReply({ status: 401, mime: 'text/plain', text: code }));
  assert.throws(() => api.checkReply({ status: 200, mime: 'text/plain', text: '<!DOCTYPE html><html>' }));
  assert.doesNotThrow(() => api.validateJS('throw Error("must not execute"); ' + code));
  assert.equal(api.validateJS('const extra = "http://192.0.2.1/ad.js"; ' + code).unsafe, true);
});

test('a fallback cannot mask a failed new host or replace the last valid source', async t => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'kelee-test-'));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const side = { ...app, sha: api.digest(code), rules: api.parsePlugin(plugin(js), app).rules };
  const legacy = 'https://kelee.one/Resource/JavaScript/HUPU/HUPU_remove_ads.js';
  let answer = code;
  const get = async u => {
    if (u === url) return plugin(js);
    if (u === js) return answer;
    if (u.endsWith('.lpx')) return plugin(legacy);
    if (u === legacy) return code;
    throw Error('unexpected URL');
  };
  const first = await api.inspect(side, url, get, work);
  assert.equal(first.current.sha, side.sha);
  const next = code.replace('body:b', 'body:b.trim()');
  answer = next;
  const second = await api.inspect(side, url, get, work);
  assert.equal(second.current.sha, api.digest(next));
  assert.match(fs.readFileSync(second.current.diff, 'utf8'), /body:b\.trim\(\)/);
  answer = '<html>not a script</html>';
  const fallback = await api.inspect(side, url, get, work);
  assert.ok(fallback.current.error);
  assert.equal(fallback.legacy.sha, side.sha);
  assert.equal(fs.readFileSync(second.current.file, 'utf8'), next);
  assert.notEqual(fallback.legacy.file, second.current.file);
});
