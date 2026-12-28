const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const regex = pattern => new RegExp(pattern.replace(/^\(\?i\)/, ''), pattern.startsWith('(?i)') ? 'i' : '');

const APP_MODULES = [
  'RedPaper_remove_ads',
  'Weibo_remove_ads',
  'Bilibili_remove_ads',
  'YouTube_remove_ads',
  'Amap_remove_ads',
  'FleaMarket_remove_ads',
  'iQiYi_remove_ads',
  'DiDi_remove_ads',
  'BaiduNetDisk_remove_ads',
  'Soul_remove_ads',
  'Reddit_remove_ads',
  'Hupu_remove_ads',
  'Umetrip_remove_ads',
  'Dewu_remove_ads',
  'WeChat_Official_Accounts_remove_ads',
  'MailMaster_remove_ads',
  'PinDuoDuo_remove_ads',
  'Quark_remove_ads',
  'JD_remove_ads',
  '12306_remove_ads',
  'Keep_remove_ads',
  'QQMusic_remove_ads',
  'TongHuaShun_remove_ads',
  'YongHui_remove_ads',
  'Damai_remove_ads',
  'SamsClub_remove_ads',
];

const AD_BLOCK_MODULES = [
  'BlockAdvertisers',
  'Block_HTTPDNS',
  'Remove_ads_by_keli',
  ...APP_MODULES,
];

function loadModule(name) {
  const source = fs.readFileSync(path.join(root, name + '.sgmodule'), 'utf8');
  const scripts = source.split('\n').filter(l => l.includes('script-path=')).map(line => {
    const url = new URL(line.match(/script-path=([^\s,]+)/)[1]);
    const prefix = '/KatyaSilva/proxy-config/main/Modules/Surge/Scripts/';
    if (url.origin !== 'https://raw.githubusercontent.com' || !url.pathname.startsWith(prefix)) {
      return {
        name: line.split(' = ')[0],
        phase: line.match(/type=http-(request|response)/)[1],
        pattern: regex(line.match(/pattern=([^,]+)/)[1]),
        file: null,
        externalUrl: url.href,
      };
    }
    return {
      name: line.split(' = ')[0],
      phase: line.match(/type=http-(request|response)/)[1],
      pattern: regex(line.match(/pattern=([^,]+)/)[1]),
      file: path.join(root, 'Scripts', url.pathname.slice(prefix.length)),
    };
  });
  const maps = source.split('\n').filter(l => l.includes(' data-type=')).map(line => ({ line, pattern: regex(line.split(' ')[0]) }));
  const rewrites = source.split('\n').filter(l => l.startsWith('http-response-jq ')).map(line => {
    const [, pattern, jq] = line.match(/^http-response-jq (\S+) '(.*)'$/);
    return { line, pattern: regex(pattern), jq };
  });
  const matching = url => [...scripts, ...maps, ...rewrites].filter(r => r.pattern.test(url));

  function run(url, input, { headers = {}, status = 200, store = new Map(), argument, rule } = {}) {
    if (!rule) {
      const matches = matching(url);
      assert.equal(matches.length, 1, url);
      rule = matches[0];
      assert.equal(rule.phase, input === undefined ? 'request' : 'response', url);
    }
    assert.ok(rule.file, 'Cannot locally execute external script: ' + rule.name);
    const calls = [];
    const context = {
      TextDecoder,
      Uint8Array,
      $request: { url, method: 'GET', headers },
      $script: { name: rule.name },
      $argument: argument,
      $persistentStore: { read: key => store.get(key), write: (value, key) => store.set(key, value) },
      $done: result => {
        if (result && result.body instanceof Uint8Array) {
          calls.push({ ...result, body: new Uint8Array(result.body) });
        } else {
          calls.push(JSON.parse(JSON.stringify(result)));
        }
      },
    };
    if (input !== undefined) {
      context.$response = {
        status,
        body: input instanceof Uint8Array || typeof input === 'string' ? input : JSON.stringify(input),
      };
    }
    vm.runInNewContext(fs.readFileSync(rule.file, 'utf8'), context, { timeout: 1000 });
    assert.equal(calls.length, 1, url);
    return calls[0];
  }
  return { name, source, scripts, maps, rewrites, matching, run };
}

module.exports = { loadModule, APP_MODULES, AD_BLOCK_MODULES };
