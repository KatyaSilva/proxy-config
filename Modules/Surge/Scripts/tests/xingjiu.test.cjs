const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const mod = fs.readFileSync(path.join(root, 'App_remove_ads.sgmodule'), 'utf8');
const options = Object.fromEntries(mod.match(/^#!arguments=(.+)$/m)[1].split(',').map(s => s.split(':')));
const rules = mod.split('\n').filter(l => l.includes('script-path=')).map(l => ({
  name: l.split(' = ')[0], phase: l.match(/type=http-(request|response)/)[1],
  pattern: new RegExp(l.match(/pattern=(?:\(\?i\))?([^,]+)/)[1], l.includes('pattern=(?i)') ? 'i' : ''),
  file: path.join(root, 'Scripts', l.split('/Scripts/')[1].split(',')[0]),
  args: l.match(/argument="([^"]*)"/)?.[1] || '',
}));

function run(url, input, headers = {}, custom = {}) {
  const phase = input === undefined ? 'request' : 'response';
  const matches = rules.filter(r => r.phase === phase && r.pattern.test(url));
  assert.equal(matches.length, 1, url);
  const [rule] = matches;
  const calls = [];
  const context = {
    $request: { url, method: 'GET', headers },
    $script: { name: rule.name },
    $environment: { system: 'iOS', 'surge-version': '6' },
    $argument: rule.args.replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => custom[k] ?? options[k]),
    $persistentStore: { read: () => null, write: () => true },
    $done: r => calls.push(JSON.parse(JSON.stringify(r))),
  };
  if (input !== undefined) context.$response = { status: 200, body: typeof input === 'string' ? input : JSON.stringify(input) };
  vm.runInNewContext(fs.readFileSync(rule.file, 'utf8'), context, { timeout: 1000 });
  assert.equal(calls.length, 1);
  return calls[0];
}

test('all module switches are wired and Cainiao leaves the Alipay gateways alone', () => {
  assert.equal(new Set(rules.map(r => r.name)).size, rules.length);
  const used = new Set([...mod.matchAll(/\{\{\{(\w+)\}\}\}/g)].map(m => m[1]));
  assert.deepEqual(new Set(Object.keys(options)), used);
  assert.doesNotMatch(mod.replaceAll('\\.', '.'), /\balipay\.com\b|Taobao_remove_ads\.js/);
  const hosts = mod.split('hostname = %APPEND% ')[1].trim().split(/,\s*/);
  assert.equal(hosts.length, new Set(hosts).size);
  for (const host of ['mobilegw.alipay.com', 'mobilegw-sibling.alipay.com']) {
    assert.ok(!rules.some(r => r.pattern.test('https://' + host + '/mgw.htm')));
  }
});

test('the shared Orange index dispatches by app key and passes unrelated apps through', () => {
  const url = 'https://dorangesource.alicdn.com/imabc123.json';
  const payload = appKey => ({ appKey, mergedNamespaces: [{ name: 'accs', version: '1' }, { name: 'unrelated' }] });
  for (const [key, resource] of [['23569910', 'nsykaccs.json'], ['23050476', 'nscnaccs.json']]) {
    const { mergedNamespaces: items } = JSON.parse(run(url, payload(key)).body);
    assert.equal(items[0].resourceId, resource);
    assert.deepEqual(items[1], { name: 'unrelated' });
    assert.equal(run('https://dorangesource.alicdn.com/' + resource).response.status, 200);
  }
  assert.deepEqual(run(url, payload('other')), {});
  assert.deepEqual(run(url, 'not json'), {});
});

test('Youku request filters, settings panel and Cainiao feed responses work', () => {
  const ad = run('https://yk-ssp.ad.youku.com/uts/v1/ad');
  assert.deepEqual(JSON.parse(ad.response.body).seats, []);
  assert.match(run('https://activity.youku.com/youku-clean-settings').response.body, /<html/i);
  const cn = run('https://cn-acs.m.cainiao.com/gw/mtop.cainiao.guoguo.nbnetflow.ads.index/1.0/');
  assert.equal(cn.response.status, 200);
  assert.match(cn.response.body, /mtop\.cainiao/);
});

test('Taobao and Youku share a search URL without consuming each other’s responses', () => {
  const url = 'https://acs.m.taobao.com/gw/mtop.relationrecommend.wirelessrecommend.recommend/2.0/';
  const video = { data: { result: [{ extData: { search_word: 'demo' } }] } };
  const shop = { data: { result: { result: { hintq_rolling: ['ad'], keep: true } } } };
  assert.deepEqual(JSON.parse(run(url, video, { 'X-AppKey': '23569910' }).body).data.result, []);
  assert.deepEqual(JSON.parse(run(url, shop, { 'User-Agent': 'Taobao' }).body).data.result.result,
    { hintq_rolling: [], keep: true });
});

test('Taobao home options and video badge filters preserve normal content', () => {
  const url = 'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.newface.awesome.get/1.0/';
  const sections = [{ sectionBizCode: 'kingkong' }, { sectionBizCode: 'content' }];
  const body = { data: { containers: { home: { base: { sections, homePagePopDatas: [1] } } } } };
  for (const flag of [true, false]) {
    const out = run(url, body, {}, { hide_home_icon_bar: flag });
    assert.deepEqual(JSON.parse(out.body).data.containers.home.base.sections, flag ? sections.slice(1) : sections);
  }
  const badge = run('https://guide-acs.m.taobao.com/gw/mtop.guge.guangguang.redpoint/1.0/', { data: { picUrl: 'ad', id: 42 } });
  assert.equal(JSON.parse(badge.body).data.picUrl, '');
  assert.equal(JSON.parse(badge.body).data.id, 42);
});

test('Luckin Coffee AI overlay switch is effective', () => {
  const url = 'https://capi.lkcoffee.com/resource/m/aigc/showAIButton';
  assert.equal(JSON.parse(run(url, {}).body).content.bubbleData, null);
  assert.deepEqual(run(url, {}, {}, { aiLuckyFloat: false }), {});
});
