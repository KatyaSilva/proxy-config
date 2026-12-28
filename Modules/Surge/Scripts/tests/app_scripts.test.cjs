const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { loadModule, APP_MODULES } = require('./collection.cjs');

const hupu = loadModule('Hupu_remove_ads');
const jd = loadModule('JD_remove_ads');
const pdd = loadModule('PinDuoDuo_remove_ads');
const railway = loadModule('12306_remove_ads');
const umetrip = loadModule('Umetrip_remove_ads');
const dewu = loadModule('Dewu_remove_ads');
const damai = loadModule('Damai_remove_ads');
const sams = loadModule('SamsClub_remove_ads');

test('All referenced local scripts compile without legacy dependencies', () => {
  const all = APP_MODULES.map(loadModule).flatMap(m => m.scripts).filter(s => s.file);
  const files = new Set(all.map(rule => rule.file));
  for (const app of ['虎扑', '小红书', '微博', '拼多多', '京东', 'Soul', '12306', '航旅纵横', '得物', '大麦', '山姆']) {
    assert.ok(all.some(rule => rule.name.startsWith(app + '_')), app);
  }
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(code, /https?:\/\/kelee\.one\/Resource\/|10\.0\.0\.5/);
    new vm.Script(code, { filename: path.basename(file) });
  }
});

test('Hupu script filters banners, hotList, lego my-page items and vipInfo', () => {
  assert.deepEqual(
    JSON.parse(hupu.run('https://games.mobileapi.hupu.com/1/1.2.34/buffer/hotList', { result: { topBanner: {}, items: [{ id: 3 }] } }).body),
    { result: { items: [{ id: 3 }] } }
  );
  assert.deepEqual(
    JSON.parse(hupu.run('https://fairy.mobileapi.hupu.com/mang/preview/banners', { data: [1], ok: true }).body),
    { ok: true }
  );
  assert.deepEqual(
    JSON.parse(hupu.run('https://bbs.mobileapi.hupu.com/3/8.0.86/bbsallapi/lego/data', {
      data: {
        cards: [
          { code: 'multiIcon', components: [{ data: { title: '个性换肤' } }, { data: { title: '收藏' } }] },
          { code: 'apps', components: [{ data: { title: '我的应用' } }] },
        ],
      },
    }).body),
    { data: { cards: [{ code: 'multiIcon', components: [{ data: { title: '收藏' } }] }] } }
  );
  assert.deepEqual(
    JSON.parse(hupu.run('https://games.mobileapi.hupu.com/3/8.0.86/bplapi/user/v1/more', { result: { vipInfo: { textInfo: 'x' }, keep: 1 } }).body),
    { result: { keep: 1 } }
  );
});

const jdBase = 'https://api.m.jd.com/client.action?functionId=';

test('JD script covers all 7 upstream endpoints while preserving 64-bit IDs', () => {
  const floors = [{ mId: 'jdDeliveryBanner' }, { mId: 'banner' }, { mId: 'status', id: 'demo' }];
  assert.deepEqual(JSON.parse(jd.run(jdBase + 'deliverLayer', { floors, order: 9 }).body), { floors: [floors[2]], order: 9 });

  assert.deepEqual(
    JSON.parse(jd.run(jdBase + 'getTabHomeInfo', { result: { iconInfo: 1, roofTop: 2, keep: 3 } }).body),
    { result: { keep: 3 } }
  );

  assert.deepEqual(
    JSON.parse(jd.run(jdBase + 'myOrderInfo', {
      floors: [
        { mId: 'plusFloor' },
        { mId: 'virtualServiceCenter', data: { virtualServiceCenters: [{ serviceList: [{ serviceTitle: '精选特惠' }, { serviceTitle: '客服' }] }] } },
        { mId: 'customerServiceFloor', data: { moreText: '更多', moreIcon: 'a', moreIcon_dark: 'b' } },
      ],
    }).body),
    {
      floors: [
        { mId: 'virtualServiceCenter', data: { virtualServiceCenters: [{ serviceList: [{ serviceTitle: '客服' }] }] } },
        { mId: 'customerServiceFloor', data: { moreText: ' ' } },
      ],
    }
  );

  assert.deepEqual(
    JSON.parse(jd.run(jdBase + 'personinfoBusiness', {
      floors: [
        { mId: 'bigSaleFloor' },
        { mId: 'basefloorinfo', data: { commonPopup: 1, commonTips: [1], floatLayer: 1, ok: 1 } },
        { mId: 'iconToolFloor', data: { nodes: [[{ functionId: 'kehufuwu' }, { functionId: 'promo' }, { functionId: 'applezhushou' }]] } },
        { mId: 'orderIdFloor', data: { commentRemindInfo: { infos: [1] } } },
        { mId: 'userinfo', data: { newPlusBlackCard: 1, name: 'u' } },
      ],
    }).body),
    {
      floors: [
        { mId: 'basefloorinfo', data: { commonTips: [], ok: 1 } },
        { mId: 'iconToolFloor', data: { nodes: [[{ functionId: 'applezhushou' }, { functionId: 'kehufuwu' }]] } },
        { mId: 'orderIdFloor', data: { commentRemindInfo: { infos: [] } } },
        { mId: 'userinfo', data: { name: 'u' } },
      ],
    }
  );

  const home = { floorList: [{ type: 'topRotate' }, { type: 'bottomXview' }, { type: 'recommend' }], webViewFloorList: [1] };
  assert.deepEqual(JSON.parse(jd.run(jdBase + 'welcomeHome', home).body), { floorList: [home.floorList[2]], webViewFloorList: [] });

  const fields = '"orderId":1234567890123456789,"ids":[-9007199254740993,9007199254740993,"9007199254740993"],"price":12.75';
  const expected = '{"code":0,' + fields + '}';
  assert.equal(jd.run(jdBase + 'orderTrackBusiness', '{"code":0,"bannerInfo":{},' + fields + '}').body, expected);
  assert.deepEqual(jd.run(jdBase + 'orderTrackBusiness', expected), {});
  assert.deepEqual(jd.run(jdBase + 'start', '{"code":9007199254740993,"images":[1]}'), {});
  assert.equal(
    jd.run(jdBase + 'start', '{"code":"0","images":[1],"showTimesDaily":9007199254740993}').body,
    '{"code":"0","images":[],"showTimesDaily":9007199254740993}'
  );
});

test('Without raw JSON support, JD and Weibo pass through unsafe IDs but still filter ordinary data', () => {
  for (const [app, url, field] of [
    [jd, jdBase + 'deliverLayer', '"bannerInfo":{}'],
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

test('Pinduoduo pickup page script removes gif promo and recommendGoods safely', () => {
  const url = 'https://m.pinduoduo.net/mdkd/package?from_app_scan=1';
  const chunk = 'https://pfile.pddpic.com/mdkd/mdkd/_next/static/chunks/9410-b8806e870a26db7d.js';
  const keep = [{ key: 'unknownPackageAction' }, { key: 'fastBindCMobilePreCheck' }, { key: 'queryStationPackageInfo', text: '</script>' }];
  const payload = { props: { pageProps: { serverData: [...keep, { key: 'recommendGoods' }] } } };
  const html = '<div>before<div class="index_gif-container_x"><div>ad</div></div>after</div>' +
    '<script src="' + chunk + '"></script><script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify(payload).replace(/</g, '\\u003c') + '</script>';
  const out = pdd.run(url, html).body;
  assert.ok(out.includes(chunk));
  assert.ok(out.includes('<div>beforeafter</div>'));
  assert.equal(out.match(/<\/script>/g).length, 2);
  const json = out.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1];
  assert.deepEqual(JSON.parse(json).props.pageProps.serverData, keep);
});

test('12306 script aborts all 5 ad/promo operations and preserves login/ticket queries', () => {
  const url = 'https://mobile.12306.cn/otsmobile/app/mgs/mgw.htm';
  for (const op of [
    'com.cars.otsmobile.integration.activityBanner',
    'com.cars.otsmobile.memberInfo.getMemberQa',
    'com.cars.otsmobile.newHomePage.initData',
    'com.cars.otsmobile.newHomePageBussData',
    'com.cars.otsmobile.paySuccBuss.bussEntryShow',
  ]) {
    assert.deepEqual(railway.run(url, undefined, { headers: { 'Operation-Type': op } }), { abort: true }, op);
  }
  for (const op of ['com.cars.otsmobile.checkLoginStatus', 'com.cars.otsmobile.queryLeftTicket', '']) {
    assert.deepEqual(railway.run(url, undefined, { headers: { 'operation-type': op } }), {}, op);
  }
});

test('Umetrip Protobuf script empties ad rpid payloads and prunes my-page membership cards', () => {
  function encodeVarint(n) {
    const out = [];
    while (n > 127) { out.push((n & 0x7f) | 0x80); n = Math.floor(n / 128); }
    out.push(n);
    return Uint8Array.from(out);
  }
  function lenField(no, payload) {
    const tag = encodeVarint(no * 8 + 2);
    const len = encodeVarint(payload.length);
    const out = new Uint8Array(tag.length + len.length + payload.length);
    out.set(tag, 0);
    out.set(len, tag.length);
    out.set(payload, tag.length + len.length);
    return out;
  }
  const url = 'https://home.umetrip.com/gateway/api/umetrip/native';
  const enc = s => new TextEncoder().encode(s);

  const adPayload = lenField(7, enc('some-ad-payload'));
  const emptied = umetrip.run(url, adPayload, { headers: { rpid: '1000019' } });
  assert.ok(emptied.body instanceof Uint8Array);
  assert.ok(emptied.body.length < adPayload.length);

  const keepRec = lenField(5, enc('{"groupId":111000,"name":"常用功能"}'));
  const dropRec = lenField(5, enc('{"groupId":111402,"name":"会员卡片"}'));
  const inner = new Uint8Array(keepRec.length + dropRec.length);
  inner.set(keepRec, 0);
  inner.set(dropRec, keepRec.length);
  const myPage = lenField(7, lenField(1, lenField(11, inner)));
  const cleaned = umetrip.run(url, myPage, { headers: { rpid: '1100001' } });
  const text = new TextDecoder().decode(cleaned.body);
  assert.ok(text.includes('常用功能'));
  assert.ok(!text.includes('会员卡片'));
});

test('Dewu script prunes my-page, discovery, tabs, search words and order noise', () => {
  assert.deepEqual(
    JSON.parse(dewu.run('https://app.dewu.com/api/v1/app/biz-aggregate/me/user-index', {
      data: {
        modules: [
          { key: 'wallet' },
          { key: 'order', data: { cards: [{ id: 1 }] } },
          { key: 'leadTools', data: { menus: [{ ext: { carouselArea: {} } }] } },
        ],
      },
    }).body),
    {
      data: {
        modules: [
          { key: 'order', data: { cards: [] } },
          { key: 'leadTools', data: { menus: [{}] } },
        ],
      },
    }
  );

  assert.deepEqual(
    JSON.parse(dewu.run('https://app.dewu.com/sns-rec/v1/search/hotword-list', {
      data: { list: [1], videoList: [2], topicList: [3] },
    }).body),
    { data: { list: [], videoList: [], topicList: [] } }
  );

  assert.deepEqual(
    JSON.parse(dewu.run('https://app.dewu.com/api/v1/app/biz-aggregate/order/buyerOrderList/agg', {
      data: {
        orderList: [{
          smallFootmark: 1,
          noteDesc: 'x',
          commonNoteList: [{ type: 10 }, { type: 1, recommendProductInfo: {} }, { type: 2, title: '正常订单' }],
        }],
      },
    }).body),
    { data: { orderList: [{ commonNoteList: [{ type: 2, title: '正常订单' }] }] } }
  );
});

test('Damai script filters ads, update prompts, home nodes and respects Surge arguments', () => {
  const base = 'https://acs.m.taobao.com/gw/';
  assert.deepEqual(
    JSON.parse(damai.run(base + 'mtop.damai.wireless.home.welcome/1.0/', { data: { adList: [1], keep: true } }).body),
    { data: { keep: true } }
  );
  assert.deepEqual(
    JSON.parse(damai.run(base + 'mtop.alibaba.emas.publish.update.get/1.0/', {
      data: { hasUpdate: true, updateInfo: [{ applicationId: '60529' }] },
    }).body),
    { data: { hasUpdate: false } }
  );
  assert.deepEqual(
    damai.run(base + 'mtop.alibaba.emas.publish.update.get/1.0/', {
      data: { hasUpdate: true, updateInfo: [{ applicationId: '99999' }] },
    }),
    {}
  );
  const aristotle = {
    data: {
      data: { top: { aiUrl: 'x', keywords: ['热搜'], title: '大麦' } },
      nodes: [
        { data: { componentId: 'dm_home_supper_banner' } },
        { data: { componentId: 'pioneer_home_hotitem_v2' } },
        { data: { componentId: 'pioneer_home_hotshow_v2' } },
        { data: { componentId: 'normal_list' } },
      ],
    },
  };
  assert.deepEqual(
    JSON.parse(damai.run(base + 'mtop.damai.mec.aristotle.get/1.0/', aristotle, {
      argument: 'hide_home_hotitem=false&hide_home_hotshow=true&hide_home_movie_coming=true',
    }).body),
    {
      data: {
        data: { top: { title: '大麦' } },
        nodes: [{ data: { componentId: 'pioneer_home_hotitem_v2' } }, { data: { componentId: 'normal_list' } }],
      },
    }
  );
  assert.deepEqual(
    JSON.parse(damai.run(base + 'mtop.film.movie/1.0/', { data: { adList: [1], advList: [2], preloadAdvList: [3], keep: 1 } }).body),
    { data: { adList: [], advList: [], preloadAdvList: [], keep: 1 } }
  );
});

test('SamsClub script blocks cartRecommend, popups, search hotwords and prunes home/discover modules', () => {
  const base = 'https://api-sams.walmartmobile.cn/api/v1/sams/';
  assert.equal(sams.matching(base + 'goods-sr-portal/cartRecommend?x').length, 1);
  assert.deepEqual(
    JSON.parse(sams.run(base + 'searchTextConf/queryList', { success: true, data: [{ word: '热搜' }] }).body),
    { success: true, data: [] }
  );
  assert.deepEqual(
    JSON.parse(sams.run(base + 'sams-user/window/get', { success: true, data: { popup: 1 } }).body),
    { success: true, data: null }
  );
  assert.deepEqual(
    JSON.parse(sams.run(base + 'batchGetDiscoverModuleData', {
      success: true,
      data: { pageModuleVOList: [{ moduleSign: 'imageAdsModule' }, { moduleSign: 'memberPosts' }] },
    }).body),
    { success: true, data: { pageModuleVOList: [{ moduleSign: 'memberPosts' }] } }
  );
  assert.deepEqual(
    JSON.parse(sams.run(base + 'getPageModuleData', {
      success: true,
      data: {
        pageModuleVOList: [
          { moduleSign: 'imageAdsModule' },
          { moduleSign: 'rankTopModule' },
          { moduleSign: 'goods', renderContent: { categories: [{ categoryContent: { originalItemList: [1] } }] } },
        ],
      },
    }).body),
    {
      success: true,
      data: { pageModuleVOList: [{ moduleSign: 'goods', renderContent: { categories: [{ categoryContent: { originalItemList: [] } }] } }] },
    }
  );
});
