const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { matching } = require('./collection.cjs');

function rewrite(url, body) {
  const matches = matching('https://' + url);
  assert.equal(matches.length, 1, url);
  assert.ok(matches[0].jq);
  const result = spawnSync('jq', ['-c', matches[0].jq], {
    input: JSON.stringify(body), encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  return JSON.parse(result.stdout);
}

test('Removed Coolapk and Luckin endpoints bypass all response and local rules', () => {
  for (const path of ['feed/detail', 'feed/replyList', 'main/dataList', 'page/dataList', 'main/indexV8', 'main/init']) {
    assert.equal(matching('https://api.coolapk.com/v6/' + path + '?x').length, 0);
  }
  for (const host of ['capi','ecapi','capisk']) {
    for (const path of ['app/adposNew', 'menu/contactor/modules', 'homePage/contactor/modules']) {
      assert.equal(matching('https://' + host + '.lkcoffee.com/resource/m/sys/' + path).length, 0);
    }
  }
});

test('Reddit ad filtering leaves content visibility preferences, NSFW data and regular posts intact', () => {
  const keep = { node: { isNsfw: true, isNsfwMediaBlocked: true, isNsfwContentShown: false, cells: [{ name: 'post' }] } };
  const input = { commentsPageAds: [1], edges: [keep, { node: { adPayload: {} } }, { node: { __typename: 'AdPost' } },
    { node: { cells: [{ __typename: 'AdMetadataCell' }] } }, { node: { isAdPost: true } }] };
  assert.deepEqual(rewrite('gql.reddit.com/', input), { commentsPageAds: [], edges: [keep] });
});

test('Xianyu and iQiyi filter advertising cards without restricting menus or organic types', () => {
  const cards = [{ alias_name: 'focus' }, { alias_name: 'play_chat_entrance' }, { alias_name: 'unknown' }];
  assert.deepEqual(rewrite('cards.iqiyi.com/views_home/3.0/qy_home?test', { cards: [...cards, { alias_name: 'ad_trueview' }] }), { cards });
  const sections = [{ template: { name: 'new' } }, { data: { clickParam: { args: { cardType: 'item' } } } }];
  const input = { data: { sections: [...sections, { data: { clickParam: { args: { cardType: 'mamaAD' } } } }], homeTopList: [1] } };
  assert.deepEqual(rewrite('acs.m.goofish.com/gw/mtop.taobao.idlehome.home.nextfresh/1.0/', input),
    { data: { sections, homeTopList: [1] } });
});

test('MailMaster, Quark, Pinduoduo and Amap retain tools, membership, categories and reminders', () => {
  const config = [{ functionName: 'new', result: { tools: [{ name: '工具' }] } }];
  assert.deepEqual(rewrite('appconf.mail.163.com/mailmaster/api/config/function.do',
    { data: { config: [...config, { functionName: 'Function-AD' }] } }), { data: { config } });
  assert.deepEqual(rewrite('open-cms-api.quark.cn/open-cms?x',
    { result: { cms_homepage_push_banner_config: {}, cms_navi_category: [1] } }), { result: { cms_navi_category: [1] } });
  assert.deepEqual(rewrite('api.pinduoduo.com/order/detail', { marketing_banner_vo: {}, shipping: { status: 3 } }),
    { shipping: { status: 3 } });
  assert.deepEqual(rewrite('m5.amap.com/ws/shield/frogserver/aocs/updatable/1?x',
    { data: { splashscreen: {}, EndNaviC3AdCard: 1, adStatementConfig: 1, feedback_banner: 1, wallet: 42, giftEntryConfig: 1 } }),
    { data: { wallet: 42, giftEntryConfig: 1 } });
  assert.deepEqual(rewrite('m5-zb.amap.com/ws/boss/car/order/content_info?x',
    { data: { lubanData: { popup: {}, kingToolBoxBubble: 1, kingToolBox: { dataList: [1] } } } }),
    { data: { lubanData: { kingToolBox: { dataList: [1] } } } });
  assert.deepEqual(rewrite('m5-zb.amap.com/ws/amap/hitch/passenger/content_info?x',
    { data: { lubanData: { banner: {}, routes: [1] } } }),
    { data: { lubanData: { routes: [1] } } });
  assert.deepEqual(rewrite('m5.amap.com/ws/smartui/near_recommend?x',
    { data: { operation_activity: {}, pois: [{ id: 1 }] } }),
    { data: { pois: [{ id: 1 }] } });
  assert.equal(matching('https://games.mobileapi.hupu.com/3/8.0.86/bplapi/banner/getLocationBanners').length, 1);
  assert.equal(matching('https://games.mobileapi.hupu.com/3/9.2.15/bplapi/banner/getLocationBanners').length, 1);
});

test('Damai hides ad lists while preserving movie releases, event listings, tickets and updates', () => {
  const root = 'acs.m.taobao.com/gw/mtop.';
  const data = { tickets: [2], nodes: [{ data: { componentId: 'pioneer_home_hotshow_v2' } }] };
  assert.deepEqual(rewrite(root + 'damai.wireless.home.welcome/1.0/', { data: { ...data, adList: [1] } }), { data });
  assert.deepEqual(rewrite(root + 'film.movie/1.0/', { data: { ...data, adList: [1] } }), { data: { ...data, adList: [] } });
  assert.deepEqual(matching('https://' + root + 'damai.mec.aristotle.get/1.0/'), []);
});

test('Dewu, Keep, Didi and 12306 suppress only identified ads', () => {
  const list = rows => ({ data: { orderList: [{ noteDesc: '待发货', commonNoteList: rows }] } });
  const notes = [{ type: 10 }, { type: 1, recommendProductInfo: {} }];
  assert.deepEqual(rewrite('app.dewu.com/api/v1/app/biz-aggregate/order/buyerOrderList/agg', list([...notes, { isAd: true }])), list(notes));
  assert.deepEqual(rewrite('api.gotokeep.com/op-engine-webapp/v1/configs', { data: { hotFeedSpotAdRequestMoment: 1, tabs: [8] } }),
    { data: { tabs: [8] } });
  assert.deepEqual(rewrite('conf.diditaxi.com.cn/homepage/v1/other/slow?x',
    { data: { order_cards: { new_loss_banner_card: {}, call_car_card_80: 1 } } }), { data: { order_cards: { call_car_card_80: 1 } } });
  assert.deepEqual(rewrite('ad.12306.cn/ad/ser/getAdList', { materialsList: [1], advertParam: {}, trace: 8 }), { trace: 8 });
});
