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

test('the five new integrations replace their previous rules and keep gateway requests scoped', () => {
  const entries = mod.split('[Map Local]')[1].split('[Body Rewrite]')[0].split('\n')
    .filter(l => l.includes(' data-type=')).map(l => l.split(' data-type='));
  for (const url of [
    'https://app.dewu.com/api/v1/app/advertisement/banner',
    'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.predict/1.0/',
    'https://api-sams.walmartmobile.cn/api/v2/sams/goods-sr-portal/cartRecommend',
  ]) {
    const local = entries.filter(([pat]) => new RegExp(pat.replace(/^\(\?i\)/, '')).test(url));
    assert.equal(local.length, 1);
    assert.match(local[0][1], /^text data="\{\}" status-code=200/);
  }
  assert.doesNotMatch(mod, /zhida\.zhihu\.com|TaobaoTravel_remove_ads|screen_promotion|mtop\\\.damai\\\.mec\\\.popup\\\.get data-type/);
  for (const url of ['https://api.zhihu.com/commercial_api/launch_v2',
    'https://acs.m.taobao.com/gw/mtop.damai.wireless.home.welcome/1.0/',
    'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.availablesplashstrategies/1.0/',
    'https://example.org/?redirect=mtop.trip.train.homepage']) {
    assert.ok(!entries.some(([pat]) => new RegExp(pat.replace(/^\(\?i\)/, '')).test(url)), url);
  }
});

test('Poizon filters promotions and preserves real orders and search entries', () => {
  const url = 'https://app.dewu.com/api/v1/app/biz-aggregate/me/user-index';
  const modules = [{ key: 'wallet' }, { key: 'creatorCenter' }, { key: 'orders' }];
  assert.deepEqual(JSON.parse(run(url, { data: { modules } }).body).data.modules, [{ key: 'orders' }]);
  const tabs = 'https://app.dewu.com/api/v1/app/index/ice/purchase-tab/list';
  assert.deepEqual(JSON.parse(run(tabs, { data: [{ tabType: 1 }, { tabType: 3 }] }).body).data, [{ tabType: 3 }]);
  assert.deepEqual(run(url, 'broken JSON'), {});
});

test('Damai home switches are independent and its shared update endpoint skips other apps', () => {
  const prefix = 'https://acs.m.taobao.com/gw/mtop.';
  const home = prefix + 'damai.mec.aristotle.get/1.0/';
  const nodes = ['pioneer_home_hotitem_v2', 'pioneer_home_hotshow_v2', 'dm_pier_movie_recommmend_show', 'tickets']
    .map(componentId => ({ data: { componentId } }));
  const flags = ['hide_home_hotitem', 'hide_home_hotshow', 'hide_home_movie_coming'];
  assert.deepEqual(JSON.parse(run(home, { data: { nodes } }).body).data.nodes, [nodes[3]]);
  for (const [index, flag] of flags.entries()) {
    const out = run(home, { data: { nodes } }, {}, { ['damai_' + flag]: false });
    assert.deepEqual(JSON.parse(out.body).data.nodes, [nodes[index], nodes[3]]);
  }
  const update = prefix + 'alibaba.emas.publish.update.get/1.0/';
  assert.deepEqual(run(update, { data: { updateInfo: [{ applicationId: 'other' }] } }), {});
  assert.equal(JSON.parse(run(update, { data: { updateInfo: [{ applicationId: '60529' }] } }).body).data.hasUpdate, false);
  const film = 'https://guide-acs.m.taobao.com/gw/mtop.film.movie/1.0/';
  assert.deepEqual(JSON.parse(run(film, { data: { adList: [1], tickets: [2] } }).body).data, { adList: [], tickets: [2] });
});

test('Fliggy handles both plain and Base64 JSON while preserving the wire format', () => {
  const url = 'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.availablesplashstrategies/1.0/';
  const body = JSON.stringify({ data: { ads: [1] }, city: '杭州' });
  for (const encoded of [true, false]) {
    const input = encoded ? Buffer.from(body).toString('base64') : body;
    const out = run(url, input).body;
    const obj = JSON.parse(encoded ? Buffer.from(out, 'base64').toString('utf8') : out);
    assert.deepEqual(obj.data.ctx.strategyMessages, []);
    assert.equal(obj.city, '杭州');
  }
  assert.deepEqual(run(url, '<html>error</html>'), {});
});

test('Sam removes ad modules, recommendations and membership prompts without dropping shopping data', () => {
  const root = 'https://api-sams.walmartmobile.cn/api/v1/sams/';
  const wrap = data => ({ success: true, code: 'OK', data, extra: 1 });
  const page = wrap({ pageModuleVOList: [{ moduleSign: 'imageAdsModule' }, { moduleSign: 'memberPosts' }] });
  for (const route of ['batchGetDiscoverModuleData', 'getPageModuleData', 'homePageRecommendByLocation']) {
    assert.deepEqual(JSON.parse(run(root + route, page).body), wrap({ pageModuleVOList: [{ moduleSign: 'memberPosts' }] }));
  }
  for (const route of ['sams-user/window/get', 'channel/portal/AdgroupData/queryNonmemberAd', 'sams-user/membership/one_card_popup']) {
    const url = root + route;
    assert.deepEqual(JSON.parse(run(url, wrap({ ad: 1 })).body), wrap(null));
    for (const input of [null, [], 1, {}, { success: false, data: { ad: 1 } }, wrap(null), wrap('changed'), 'bad']) {
      assert.deepEqual(run(url, input), {});
    }
  }
  for (const route of ['trade/order/getOftenBuyGoods', 'configuration/personCenterEntrance/query',
    'configuration/appVersionUpdate/getAppVersionUpdateInfo', 'configuration/portal/beUpdate',
    'channel/portal/AdgroupData/queryUserActivityTask', 'goods-portal/spu/searchRecommendPool',
    'trade/order/list?next=sams-user/window/get']) {
    assert.deepEqual(run(root + route, wrap({ items: [1] })), {});
  }
  assert.deepEqual(JSON.parse(run(root + 'searchTextConf/queryList', wrap(['ad'])).body), wrap([]));
});

test('Zhihu panel, launch and feed use separate switches from Youku', () => {
  const panel = run('https://www.zhihu.com/zhihu-clean-settings');
  assert.equal(panel.response.status, 200);
  assert.match(panel.response.body, /zhihu-clean-settings/);
  assert.equal(Object.keys(options).filter(k => k.startsWith('zhihu_')).length, 60);
  const launch = run('https://api.zhihu.com/commercial_api/launch_v2');
  assert.deepEqual(JSON.parse(JSON.parse(launch.response.body).launch).ads, []);
  const preset = 'https://api.zhihu.com/search/preset_words';
  assert.deepEqual(run(preset, undefined, {}, { zhihu_sPreset: false }), {});
  assert.deepEqual(JSON.parse(run(preset, undefined, {}, { sPreset: false }).response.body).words, []);
  const feed = run('https://api.zhihu.com/topstory/recommend', { ad_info: 1, data: [{ type: 'feed_advert' }, { type: 'answer', id: 5 }] });
  assert.deepEqual(JSON.parse(feed.body), { data: [{ type: 'answer', id: 5 }] });
});
