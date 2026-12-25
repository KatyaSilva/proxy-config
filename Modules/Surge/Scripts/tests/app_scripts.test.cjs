const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const base = 'https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/';
const mod = fs.readFileSync(path.join(root, 'App_remove_ads.sgmodule'), 'utf8');
const rules = mod.split('\n').filter(l => /^[^#;\s].*script-path=/.test(l)).map(line => ({
  name: line.split(' = ')[0],
  url: line.match(/script-path=([^,\s]+)/)[1],
  match: new RegExp(line.match(/pattern=(?:\(\?i\))?([^,]+)/)[1], line.includes('pattern=(?i)') ? 'i' : ''),
}));

function source(url) {
  assert.ok(url.startsWith(base + 'Scripts/'), 'Unexpected download path ' + url);
  return fs.readFileSync(path.join(root, url.slice(base.length)), 'utf8');
}

test('Every app script resolves to a repository file without a legacy KeLee dependency', () => {
  for (const [app, count] of Object.entries({ 虎扑: 4, 小红书: 12, 微博: 20, 拼多多: 1, 京东: 1, Soul: 1, 淘宝: 6 })) {
    assert.equal(rules.filter(r => r.name.startsWith(app + '_')).length, count, app);
  }
  for (const url of new Set(rules.map(r => r.url))) {
    const code = source(url);
    assert.doesNotMatch(code, /https?:\/\/kelee\.one\/Resource\//);
    new vm.Script(code, { filename: url });
  }
});

function run(url, input, status = 200) {
  const matches = rules.filter(r => r.match.test(url));
  assert.equal(matches.length, 1, url);
  const calls = [];
  const body = typeof input === 'string' ? input : JSON.stringify(input);
  vm.runInNewContext(source(matches[0].url), {
    $request: { url, method: 'GET' },
    $response: { status, body },
    $persistentStore: { read: () => null, write: () => true },
    $done: result => calls.push(JSON.parse(JSON.stringify(result))),
  }, { timeout: 1000 });
  assert.equal(calls.length, 1, url);
  return calls[0];
}

const hupu = 'https://games.mobileapi.hupu.com/1/1.2.34/buffer/hotList';
const red = 'https://rec.xiaohongshu.com/api/sns/v6/homefeed?cursor=demo';
const weibo = 'https://sdkapp.uve.weibo.com/interface/sdk/sdkad.php';
const pdd = 'https://m.pinduoduo.net/mdkd/package?from_app_scan=1';
const jd = 'https://api.m.jd.com/client.action?functionId=';
const soul = 'https://api-user.soulapp.cn/homepage/diamond/position/info';
const taobao = 'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.newface.awesome.get/1.0/';

test('Hupu and Xiaohongshu filter promotions and preserve feed items', () => {
  const result = { topBanner: {}, items: [{ id: 3 }] };
  assert.deepEqual(JSON.parse(run(hupu, { result }).body), { result: { items: result.items } });
  const data = [{ id: 1, ads_info: {} }, { id: 2, model_type: 'note' }];
  assert.deepEqual(JSON.parse(run(red, { data, cursor: 1 }).body), { data: [data[1]], cursor: 1 });
});

test('Weibo handles the SDK trailing OK and ordinary preload JSON separately', () => {
  const sdk = run(weibo, '{"show_push_splash_ad":true,"ads":[{"displaytime":5}]}OK').body;
  assert.ok(sdk.endsWith('OK'));
  const parsed = JSON.parse(sdk.slice(0, -2));
  assert.equal(parsed.show_push_splash_ad, false);
  assert.equal(parsed.ads[0].displaytime, 0);
  const preload = run('https://bootpreload.uve.weibo.com/v2/ad/preload', { ads: [{ display_duration: 5 }] });
  assert.equal(JSON.parse(preload.body).ads[0].display_duration, 0);
});

test('JD keeps the order and delivery status, Soul keeps unrelated services', () => {
  const floors = [{ mId: 'jdDeliveryBanner' }, { mId: 'status', id: 'demo' }];
  assert.deepEqual(JSON.parse(run(jd + 'deliverLayer', { floors, order: 9 }).body), { floors: [floors[1]], order: 9 });
  const data = [{ code: 'SHOP' }, { code: 'OTHER' }];
  assert.deepEqual(JSON.parse(run(soul, { data }).body), { data: [data[1]] });
});

test('Taobao blocks splash and poplayer with local JSON and strips home popups', () => {
  const local = mod.split('[Map Local]')[1].split('[Body Rewrite]')[0].split('\n')
    .filter(l => l.startsWith('^')).map(l => l.split(' data-type='));
  for (const url of ['https://poplayer.template.alibaba.com/demo.json',
    'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.splash.awesome.get/1.0/']) {
    const matched = local.filter(([pattern]) => new RegExp(pattern).test(url));
    assert.equal(matched.length, 1);
    assert.match(matched[0][1], /text data="\{\}" status-code=200/);
  }
  const data = { containers: { home: { base: { homePagePopDatas: [1], keep: 42 } } } };
  assert.deepEqual(JSON.parse(run(taobao, { data }).body).data.containers.home.base,
    { homePagePopDatas: [], keep: 42 });
});

test('Pinduoduo keeps its own JS, pickup data, surrounding HTML and escaped script text', () => {
  const chunk = 'https://pfile.pddpic.com/mdkd/mdkd/_next/static/chunks/9410-b8806e870a26db7d.js';
  const keep = [{ key: 'fastBindCMobilePreCheck' }, { key: 'queryStationPackageInfo', text: '</script>' }];
  const payload = { props: { pageProps: { serverData: [...keep, { key: 'recommendGoods' }] } } };
  const html = '<div>before<div class="index_gif-container_x"><div>ad</div></div>after</div>' +
    '<script src="' + chunk + '"></script><script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify(payload).replace(/</g, '\\u003c') + '</script>';
  const out = run(pdd, html).body;
  assert.ok(out.includes(chunk));
  assert.ok(out.includes('<div>beforeafter</div>'));
  assert.equal(out.match(/<\/script>/g).length, 2);
  const json = out.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1];
  assert.deepEqual(JSON.parse(json).props.pageProps.serverData, keep);
});

test('Failures, malformed payloads and unrecognized pickup pages pass through once', () => {
  for (const url of [hupu, red, weibo, pdd, jd + 'start', soul, taobao]) {
    for (const bad of ['', 'bad json', '<html>error</html>']) assert.deepEqual(run(url, bad), {});
    assert.deepEqual(run(url, { data: {}, result: {} }, 503), {});
  }
  const unknown = '<script id="__NEXT_DATA__">{"props":{"pageProps":{"serverData":[{"key":"delivery"}]}}}</script>';
  assert.deepEqual(run(pdd, unknown), {});
  assert.deepEqual(run(pdd, '<div>keep</div><script>var label = "index_gif-container"</script>'), {});
});
