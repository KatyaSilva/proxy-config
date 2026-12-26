const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const regex = pattern => new RegExp(pattern.replace(/^\(\?i\)/, ''), pattern.startsWith('(?i)') ? 'i' : '');

function loadModule(name) {
  const source = fs.readFileSync(path.join(root, name + '.sgmodule'), 'utf8');
  const scripts = source.split('\n').filter(l => l.includes('script-path=')).map(line => {
    const url = new URL(line.match(/script-path=([^\s,]+)/)[1]);
    const prefix = '/KatyaSilva/proxy-config/main/Modules/Surge/Scripts/';
    assert.ok(url.origin === 'https://raw.githubusercontent.com' && url.pathname.startsWith(prefix));
    return {
      name: line.split(' = ')[0], phase: line.match(/type=http-(request|response)/)[1],
      pattern: regex(line.match(/pattern=([^,]+)/)[1]), file: path.join(root, 'Scripts', url.pathname.slice(prefix.length)),
    };
  });
  const maps = source.split('\n').filter(l => l.includes(' data-type=')).map(line => ({ line, pattern: regex(line.split(' ')[0]) }));
  const rewrites = source.split('\n').filter(l => l.startsWith('http-response-jq ')).map(line => {
    const [, pattern, jq] = line.match(/^http-response-jq (\S+) '(.*)'$/);
    return { line, pattern: regex(pattern), jq };
  });
  const matching = url => [...scripts, ...maps, ...rewrites].filter(r => r.pattern.test(url));

  function run(url, input, { headers = {}, status = 200, store = new Map(), rule } = {}) {
    if (!rule) {
      const matches = matching(url);
      assert.equal(matches.length, 1, url);
      rule = matches[0];
      assert.equal(rule.phase, input === undefined ? 'request' : 'response', url);
    }
    const calls = [];
    const context = {
      $request: { url, method: 'GET', headers }, $script: { name: rule.name },
      $persistentStore: { read: key => store.get(key), write: (value, key) => store.set(key, value) },
      $done: result => calls.push(JSON.parse(JSON.stringify(result))),
    };
    if (input !== undefined) context.$response = { status, body: typeof input === 'string' ? input : JSON.stringify(input) };
    vm.runInNewContext(fs.readFileSync(rule.file, 'utf8'), context, { timeout: 1000 });
    assert.equal(calls.length, 1, url);
    return calls[0];
  }
  return { source, scripts, maps, rewrites, matching, run };
}
module.exports = { ...loadModule('App_remove_ads'), loadModule };
