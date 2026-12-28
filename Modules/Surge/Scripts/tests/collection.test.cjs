const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { loadModule, APP_MODULES, AD_BLOCK_MODULES } = require('./collection.cjs');

const surgeRoot = path.resolve(__dirname, '../..');
const loadedAppModules = APP_MODULES.map(loadModule);
const loadedAdModules = AD_BLOCK_MODULES.map(loadModule);

test('Retired collection and dropped app files are removed and every ad module declares #!category=去广告', () => {
  for (const retired of [
    path.join(surgeRoot, 'App_remove_ads.sgmodule'),
    path.join(surgeRoot, 'Scripts/Apps/Fliggy.js'),
    path.join(surgeRoot, 'Scripts/Apps/SamsClub.js'),
    path.join(surgeRoot, 'Scripts/app_compat.js'),
  ]) {
    assert.equal(fs.existsSync(retired), false, 'Should be removed: ' + retired);
  }

  for (const mod of loadedAdModules) {
    assert.match(mod.source, /^#!category=去广告$/m, mod.name + ' missing #!category=去广告');
    assert.doesNotMatch(mod.source, /max-size=-1\b/, mod.name + ' must not use unbounded max-size=-1');
  }
  assert.doesNotMatch(loadModule('WeChat_Redirect').source, /max-size=-1\b/);

  const files = new Set();
  for (const mod of loadedAppModules) {
    assert.equal(new Set(mod.scripts.map(s => s.name)).size, mod.scripts.length, mod.name);
    const hostMatch = mod.source.match(/^hostname = %APPEND% (.+)$/m);
    if (hostMatch) {
      const hosts = hostMatch[1].split(/,\s*/);
      assert.equal(hosts.length, new Set(hosts).size, mod.name + ' duplicate MITM host');
    }
    const rewritePatterns = mod.rewrites.map(r => r.line.split(' ')[1]);
    assert.equal(rewritePatterns.length, new Set(rewritePatterns).size, mod.name + ' duplicate Body Rewrite pattern');
    for (const rule of mod.scripts) {
      if (rule.file) files.add(rule.file);
    }
  }

  const scriptsDir = path.join(__dirname, '../Apps');
  for (const file of fs.readdirSync(scriptsDir).filter(f => f.endsWith('.js'))) {
    assert.ok(files.has(path.join(scriptsDir, file)), file + ' has no consumer');
  }
});

test('Standalone app modules do not overlap MITM hostnames with each other', () => {
  const owners = new Map();
  for (const mod of loadedAppModules) {
    const hostMatch = mod.source.match(/^hostname = %APPEND% (.+)$/m);
    if (!hostMatch) continue;
    for (const host of hostMatch[1].split(/,\s*/)) {
      assert.equal(owners.has(host), false, `MITM host ${host} duplicated between ${owners.get(host)} and ${mod.name}`);
      owners.set(host, mod.name);
    }
  }
});

test('Every local ad replacement has a valid response and every jq rule preserves unknown shapes', () => {
  const allMaps = loadedAppModules.flatMap(m => m.maps);
  const allRewrites = loadedAppModules.flatMap(m => m.rewrites);
  assert.ok(allMaps.length > 0 && allRewrites.length > 0);

  for (const rule of allMaps) {
    if (rule.line.includes('data-type=tiny-gif')) continue;
    if (rule.line.includes('status-code=404')) {
      assert.match(rule.line, /data-type=text data="" status-code=404/);
      continue;
    }
    const match = rule.line.match(/data-type=(text|base64) data="(.*)" status-code=200/);
    assert.ok(match, rule.line);
    const [, type, value] = match;
    JSON.parse(type === 'text' ? value : Buffer.from(value, 'base64').toString());
  }

  const input = [null, 3, [], {}, { data: 4 }, { data: { items: 'unknown' } }, { success: false, data: { adList: [1] } }];
  for (const rule of allRewrites) {
    const out = spawnSync('jq', ['-c', 'map(' + rule.jq + ')'], { input: JSON.stringify(input), encoding: 'utf8' });
    assert.equal(out.status, 0, rule.line + '\n' + out.stderr);
    assert.deepEqual(JSON.parse(out.stdout), input, rule.line);
  }
});

test('Every local response script fails open on malformed bodies or HTTP errors', () => {
  for (const mod of loadedAppModules) {
    if (mod.name === 'Bilibili_remove_ads' || mod.name === 'YouTube_remove_ads') continue;
    for (const rule of mod.scripts.filter(s => s.phase === 'response' && s.file)) {
      for (const [input, status] of [['not json', 200], [{ data: null }, 500], [new Uint8Array([0xff, 0xff]), 200]]) {
        assert.deepEqual(mod.run('https://example.org/unknown', input, { rule, status }), {}, `${mod.name}:${rule.name}`);
      }
    }
  }
});
