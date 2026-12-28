const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { scripts, run, matching, loadModule } = require('./collection.cjs');

test('All referenced scripts are in the repository and compile without legacy dependencies', () => {
  const all = [...scripts, ...loadModule('RedPaper_remove_ads').scripts, ...loadModule('Weibo_remove_ads').scripts];
  const files = new Set(all.map(rule => rule.file));
  for (const app of ['虎扑', '小红书', '微博', '拼多多', '京东', 'Soul', '山姆']) {
    assert.ok(all.some(rule => rule.name.startsWith(app + '_')), app);
  }
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(code, /https?:\/\/kelee\.one\/Resource\//);
    new vm.Script(code, { filename: path.basename(file) });
  }
});

const hupu = 'https://games.mobileapi.hupu.com/1/1.2.34/buffer/hotList';
const pdd = 'https://m.pinduoduo.net/mdkd/package?from_app_scan=1';
const jd = 'https://api.m.jd.com/client.action?functionId=';
const soul = 'https://api-user.soulapp.cn/chat/limitInfo';

test('Hupu filters promotions and preserves feed items', () => {
  const result = { topBanner: {}, items: [{ id: 3 }] };
  assert.deepEqual(JSON.parse(run(hupu, { result }).body), { result: { items: result.items } });
});

test('JD keeps delivery status and native tabs, Soul only changes the private chat limit', () => {
  const floors = [{ mId: 'jdDeliveryBanner' }, { mId: 'status', id: 'demo' }];
  assert.deepEqual(JSON.parse(run(jd + 'deliverLayer', { floors, order: 9 }).body), { floors: [floors[1]], order: 9 });
  const home = { floorList: [{ type: 'topRotate' }, { type: 'bottomXview' }, { type: 'recommend' }], webViewFloorList: [1] };
  assert.deepEqual(JSON.parse(run(jd + 'welcomeHome', home).body), { ...home, floorList: [home.floorList[0], home.floorList[2]] });
  const data = { limit: true, quota: 1, other: [{ code: 'SHOP' }] };
  assert.deepEqual(JSON.parse(run(soul, { data }).body), { data: { ...data, limit: false } });
  for (const body of [{ data: { limit: false } }, { data: { limit: 'unknown' } }, { success: false, data }]) {
    assert.deepEqual(run(soul, body), {});
  }
  assert.equal(matching('https://api-user.soulapp.cn/homepage/diamond/position/info').length, 0);
});

test('JD removes the delivery banner without rounding numeric IDs or converting strings', () => {
  const fields = '"orderId":1234567890123456789,"ids":[-9007199254740993,9007199254740993,"9007199254740993"],"price":12.75';
  const url = jd + 'orderTrackBusiness';
  const expected = '{"code":0,' + fields + '}';
  assert.equal(run(url, '{"code":0,"bannerInfo":{},' + fields + '}').body, expected);
  assert.deepEqual(run(url, expected), {});
});

test('JD handles unusually large status and counter values without losing the response', () => {
  assert.deepEqual(run(jd + 'start', '{"code":9007199254740993,"images":[1]}'), {});
  assert.equal(run(jd + 'start', '{"code":"0","images":[1],"showTimesDaily":9007199254740993}').body,
    '{"code":"0","images":[],"showTimesDaily":9007199254740993}');
});

test('Without raw JSON support, JD and Weibo pass through unsafe IDs but still filter ordinary data', () => {
  for (const [app, url, field] of [
    [{ matching }, jd + 'deliverLayer', '"bannerInfo":{}'],
    [loadModule('Weibo_remove_ads'), 'https://api.weibo.cn/2/statuses/show', '"reward_info":{}'],
  ]) {
    const code = fs.readFileSync(app.matching(url)[0].file, 'utf8');
    for (const id of ['9007199254740993', '7']) {
      const calls = [];
      vm.runInNewContext(code, {
        JSON: { parse: JSON.parse, stringify: JSON.stringify },
        $request: { url }, $response: { status: 200, body: '{"id":' + id + ',' + field + '}' },
        $done: value => calls.push(JSON.parse(JSON.stringify(value))),
      }, { timeout: 1000 });
      assert.deepEqual(calls, [id === '7' ? { body: '{"id":7}' } : {}]);
    }
  }
});

test('Pinduoduo keeps its own JS, pickup data, surrounding HTML and escaped script text', () => {
  const chunk = 'https://pfile.pddpic.com/mdkd/mdkd/_next/static/chunks/9410-b8806e870a26db7d.js';
  const keep = [{ key: 'unknownPackageAction' }, { key: 'fastBindCMobilePreCheck' }, { key: 'queryStationPackageInfo', text: '</script>' }];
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
  for (const url of [hupu, pdd, jd + 'start', soul]) {
    for (const bad of ['', 'bad json', '<html>error</html>']) assert.deepEqual(run(url, bad), {});
    assert.deepEqual(run(url, { data: {}, result: {} }, { status: 503 }), {});
  }
  const unknown = '<script id="__NEXT_DATA__">{"props":{"pageProps":{"serverData":[{"key":"delivery"}]}}}</script>';
  assert.deepEqual(run(pdd, unknown), {});
  assert.deepEqual(run(pdd, '<div>keep</div><script>var label = "index_gif-container"</script>'), {});
});
