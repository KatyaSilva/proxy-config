const { test } = require('node:test');
const assert = require('node:assert/strict');
const { run, matching, source } = require('./collection.cjs');

test('App gateways exclude Alipay, unrelated shared settings, and recommendation services', () => {
  assert.doesNotMatch(source.replaceAll('\\.', '.'), /\balipay\.com\b|Taobao_remove_ads\.js|zhida\.zhihu\.com|TaobaoTravel_remove_ads/);
  for (const url of [
    'https://mobilegw.alipay.com/mgw.htm', 'https://mobilegw-sibling.alipay.com/mgw.htm',
    'https://dorangesource.alicdn.com/imabc123.json', 'https://dorangesource.alicdn.com/nsykaccs.json',
    'https://dorangesource.alicdn.com/nscnaccs.json', 'https://acs.m.taobao.com/gw/mtop.trip.hotel.hotelhome/1.0/',
    'https://api-sams.walmartmobile.cn/api/v2/sams/goods-sr-portal/cartRecommend',
    'https://acs.m.taobao.com/gw/mtop.relationrecommend.wirelessrecommend.recommend/2.0/',
    'https://example.org/?redirect=mtop.trip.train.homepage',
  ]) assert.equal(matching(url).length, 0, url);
});

test('Youku and Cainiao respond locally only on their ad paths', () => {
  assert.deepEqual(JSON.parse(run('https://yk-ssp.ad.youku.com/uts/v1/ad').response.body).seats, []);
  assert.deepEqual(JSON.parse(run('https://yk-ssp.ad.youku.com/unite').response.body).VAL, []);
  const cn = run('https://cn-acs.m.cainiao.com/gw/mtop.cainiao.guoguo.nbnetflow.ads.index/1.0/');
  assert.equal(cn.response.status, 200);
  assert.deepEqual(JSON.parse(cn.response.body).data.result, []);
  const rows = [{ pitId: '2834', order: 'ok' }, { pitId: '1334', package: 'ready' }];
  const result = run('https://cn-acs.m.cainiao.com/gw/mtop.cainiao.guoguo.tdwxgateway.ads.show/1.0/',
    { data: { result: [...rows, { pitId: '553', adId: 'a' }] } });
  assert.deepEqual(JSON.parse(result.body), { data: { result: rows } });
  const batch = 'https://netflow-mtop.cainiao.com/gw/mtop.cainiao.guoguo.nbnetflow.ads.batch.show/1.0/';
  const permit = value => ({ materialContentMapper: { forbidSplashAdInfo: { forbid: value } } });
  const slots = { '553#1': [{ id: 'splash' }, permit('false')], '2834': [{ adId: 1, pickup: 'keep' }] };
  assert.deepEqual(JSON.parse(run(batch, { data: { result: slots } }).body).data.result,
    { ...slots, '553#1': [permit('true')] });
  for (const url of ['https://app.dewu.com/api/v1/app/advertisement/banner',
    'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.predict/1.0/']) {
    assert.equal(matching(url).length, 1);
    assert.match(matching(url)[0].line, /text data="\{\}" status-code=200/);
  }
});

test('Youku removes pre-rolls and ad components, leaving playback, channels and normal content intact', () => {
  const root = 'https://acs.m.taobao.com/gw/mtop.youku.';
  const keep = { stream: [{ url: 'https://media.test' }], vip: false, user: 'regular' };
  const result = run(root + 'play.ups.appinfo.get/1.0/', { data: { data: { ...keep, ad: {}, ykad: {} } } });
  assert.deepEqual(JSON.parse(result.body), { data: { data: keep } });
  const preview = run('https://ups.youku.com/ups/qget.json?vid=123', { data: [{ main: { ...keep, ad: {} } }] });
  assert.deepEqual(JSON.parse(preview.body), { data: [{ main: keep }] });
  const show = { typeName: 'channel', data: { title: '电影', tabs: ['体育', '少儿'] } };
  const home = run(root + 'columbus.home.query/1.0/', { data: { nodes: [show, { typeName: 'AD_COMPONENT' }] } });
  assert.deepEqual(JSON.parse(home.body), { data: { nodes: [show] } });
  const scripts = run(root + 'pisp.scripts.get/1.0/', { data: { data: { groupList: [
    { instanceList: [{ isAd: 1 }, { type: 'episode' }] }, { groupName: '广告' }] } } });
  assert.deepEqual(JSON.parse(scripts.body).data.data.groupList, [{ instanceList: [{ type: 'episode' }] }]);
});

test('Fliggy keeps plain or Base64 payload format, city and travel services when removing splash ads', () => {
  const url = 'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.availablesplashstrategies/1.0/';
  const body = JSON.stringify({ data: { ads: [1], ctx: { strategyMessages: [1], keep: true } }, city: '杭州' });
  for (const encoded of [true, false]) {
    const input = encoded ? Buffer.from(body).toString('base64') : body;
    const out = run(url, input).body;
    const obj = JSON.parse(encoded ? Buffer.from(out, 'base64').toString('utf8') : out);
    assert.deepEqual(obj, { data: { ads: [], ctx: { strategyMessages: [], keep: true } }, city: '杭州' });
  }
  assert.deepEqual(run(url, '<html>error</html>'), {});
  assert.deepEqual(run(url, { data: { ads: [1] }, ret: ['FAIL::error'] }), {});
});

test('Sam removes splash and ad modules but preserves rankings, goods, membership and user actions', () => {
  const root = 'https://api-sams.walmartmobile.cn/api/v1/sams/';
  const wrap = data => ({ success: true, code: 'OK', data, extra: 1 });
  const normal = [{ moduleSign: 'memberPosts' }, { moduleSign: 'rankTopModule' },
    { renderContent: { categories: [{ categoryContent: { originalItemList: [1] } }] } }, null];
  const page = wrap({ pageModuleVOList: [{ moduleSign: 'imageAdsModule' }, ...normal] });
  for (const route of ['batchGetDiscoverModuleData', 'getPageModuleData', 'homePageRecommendByLocation', 'channel/portal/getPageModuleData']) {
    assert.deepEqual(JSON.parse(run(root + route, page).body), wrap({ pageModuleVOList: normal }));
  }
  for (const [route, before, after] of [
    ['sams-user/screen_promotion/get_valid_list', { screenPromotionList: [1], cacheImageUrl: ['url'] }, { screenPromotionList: [], cacheImageUrl: [] }],
    ['sams-user/screen_promotion/get', { isPromotion: true }, { isPromotion: false }],
    ['channel/portal/AdgroupData/queryAdgroup', { adgroupDataList: [1] }, { adgroupDataList: [] }],
    ['channel/portal/AdgroupData/queryNonmemberAd', { ad: 1 }, null],
  ]) {
    assert.deepEqual(JSON.parse(run(root + route, wrap(before)).body), wrap(after));
    for (const input of [null, [], 1, {}, { success: false, data: before }, wrap(null), wrap('changed'), 'bad']) {
      assert.deepEqual(run(root + route, input), {});
    }
  }
  for (const route of ['trade/order/getOftenBuyGoods', 'configuration/personCenterEntrance/query', 'searchTextConf/queryList',
    'configuration/appVersionUpdate/getAppVersionUpdateInfo', 'configuration/portal/beUpdate', 'sams-user/window/get',
    'channel/portal/AdgroupData/queryUserActivityTask', 'goods-portal/spu/searchRecommendPool', 'sams-user/membership/one_card_popup',
    'trade/order/list?next=sams-user/screen_promotion/get']) assert.equal(matching(root + route).length, 0);
});

test('Zhihu filters splash, banners and explicit ad cards without a panel or profile edits', () => {
  const api = 'https://api.zhihu.com/';
  for (const path of ['launch_v2', 'real_time_launch_v2']) {
    const launch = run(api + 'commercial_api/' + path + '?v=1').response;
    assert.equal(launch.status, 200);
    assert.deepEqual(JSON.parse(JSON.parse(launch.body).launch).ads, []);
  }
  const bottom = run(api + 'commercial_api/answer/123/bottom-v2').response;
  assert.deepEqual(JSON.parse(JSON.parse(bottom.body).adjson), { ads: [] });
  const normal = [{ type: 'answer', id: 5, title: '广告行业', target: { author: 'a' } }, { type: 'unknown' }, null];
  const feed = { ad_info: 1, data: [{ type: 'feed_advert' }, { target: { type: 'ad' } },
    { ad_info: { ad_id: '1' } }, ...normal], paging: { next: 'keep' } };
  for (const endpoint of ['topstory/recommend', 'v4/topstory/hot-list/total', 'search_v3', 'v4/questions/1/answers']) {
    assert.deepEqual(JSON.parse(run(api + endpoint + '?x', feed).body), { data: normal, paging: feed.paging });
  }
  const answer = { content: 'answer', voteup_count: 10, author: {}, related: [1], ai_summary: 'keep' };
  assert.deepEqual(run('https://page-info.zhihu.com/answers/v2/123', answer), {});
  assert.deepEqual(run(api + 'topstory/recommend', { error: { code: 403 }, ...feed }), {});
});
