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

test('Coolapk removes explicit sponsored cards and preserves hot search, future entries and tools', () => {
  const normal = [{ entityId: 944 }, { entityId: 999999, title: '新增功能' }, { entityId: 8639 },
    { entityTemplate: 'imageScaleCard', title: '酷安热搜' }, { title: '领取我的红包' }, {}, null, 7];
  for (const endpoint of ['main/indexV8', 'main/dataList', 'page/dataList', 'feed/replyList']) {
    const url = 'api.coolapk.com/v6/' + endpoint + '?x';
    assert.deepEqual(rewrite(url, { data: [...normal, { entityTemplate: 'sponsorCard' }] }), { data: normal });
    for (const body of [{}, { data: null }, { data: {} }, { data: [] }, { code: -1, message: 'error' }]) {
      assert.deepEqual(rewrite(url, body), body);
    }
  }
  assert.equal(matching('https://api.coolapk.com/v6/main/init?x').length, 0);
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
    { data: { splashscreen: {}, EndNaviC3AdCard: 1, wallet: 42, giftEntryConfig: 1 } }), { data: { wallet: 42, giftEntryConfig: 1 } });
});

test('Damai hides ad lists while preserving movie releases, event listings, tickets and updates', () => {
  const root = 'acs.m.taobao.com/gw/mtop.';
  const data = { tickets: [2], nodes: [{ data: { componentId: 'pioneer_home_hotshow_v2' } }] };
  assert.deepEqual(rewrite(root + 'damai.wireless.home.welcome/1.0/', { data: { ...data, adList: [1] } }), { data });
  assert.deepEqual(rewrite(root + 'film.movie/1.0/', { data: { ...data, adList: [1] } }), { data: { ...data, adList: [] } });
  assert.deepEqual(matching('https://' + root + 'damai.mec.aristotle.get/1.0/'), []);
});

test('Luckin, Dewu, Keep, Didi and 12306 suppress only identified ads', () => {
  const root = 'capi.lkcoffee.com/resource/m/sys/';
  assert.deepEqual(rewrite(root + 'app/adposNew', { content: { id: 1 }, code: 1 }), { content: null, code: 1 });
  assert.deepEqual(rewrite(root + 'menu/contactor/modules', { content: { planCode: 'x', isPop: 1, other: 2 } }),
    { content: { planCode: 'x', isPop: 0, other: 2 } });
  const list = rows => ({ data: { orderList: [{ noteDesc: '待发货', commonNoteList: rows }] } });
  const notes = [{ type: 10 }, { type: 1, recommendProductInfo: {} }];
  assert.deepEqual(rewrite('app.dewu.com/api/v1/app/biz-aggregate/order/buyerOrderList/agg', list([...notes, { isAd: true }])), list(notes));
  assert.deepEqual(rewrite('api.gotokeep.com/op-engine-webapp/v1/configs', { data: { hotFeedSpotAdRequestMoment: 1, tabs: [8] } }),
    { data: { tabs: [8] } });
  assert.deepEqual(rewrite('conf.diditaxi.com.cn/homepage/v1/other/slow?x',
    { data: { order_cards: { new_loss_banner_card: {}, call_car_card_80: 1 } } }), { data: { order_cards: { call_car_card_80: 1 } } });
  assert.deepEqual(rewrite('ad.12306.cn/ad/ser/getAdList', { materialsList: [1], advertParam: {}, trace: 8 }), { trace: 8 });
});
