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

test('Dewu and Fliggy retain their local ad responses', () => {
  for (const url of ['https://app.dewu.com/api/v1/app/advertisement/banner',
    'https://acs.m.taobao.com/gw/mtop.fliggy.crm.screen.predict/1.0/']) {
    assert.equal(matching(url).length, 1);
    assert.match(matching(url)[0].line, /text data="\{\}" status-code=200/);
  }
});

test('Taobao and Youku are handled outside the collection, including their shared API hosts', () => {
  for (const url of [
    'https://yk-ssp.ad.youku.com/uts/v1/ad', 'https://yk-ssp.ad.youku.com/unite',
    'https://ups.youku.com/ups/qget.json?vid=123',
    'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.splash.awesome.get/1.0/',
    'https://acs.m.taobao.com/gw/mtop.taobao.auge.delivery.private.popup.control/1.0/',
    'https://acs.m.taobao.com/gw/mtop.taobao.wireless.home.newface.awesome.get/1.0/',
    'https://acs.m.taobao.com/gw/mtop.relationrecommend.newfacerecommend.recommend/1.0/',
    'https://acs.m.taobao.com/gw/mtop.youku.play.ups.appinfo.get/1.0/',
    'https://acs.m.taobao.com/gw/mtop.youku.columbus.home.query/1.0/',
    'https://youku-acs.m.taobao.com/gw/mtop.youku.pisp.scripts.get/1.0/',
  ]) assert.equal(matching(url).length, 0, url);
  const hosts = source.split('hostname = %APPEND% ')[1].trim().split(', ');
  assert.deepEqual(hosts.filter(host => host.endsWith('.taobao.com')).sort(), ['acs.m.taobao.com', 'guide-acs.m.taobao.com']);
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

test('Zhihu requests and responses bypass the collection', () => {
  for (const path of ['commercial_api/launch_v2', 'commercial_api/real_time_launch_v2',
    'commercial_api/answer/123/bottom-v2', 'topstory/recommend', 'v4/topstory/hot-list/total',
    'search_v3', 'v4/questions/1/answers', 'answers/v2/123']) {
    for (const host of ['api', 'www', 'page-info', 'billboard-er']) {
      assert.equal(matching('https://' + host + '.zhihu.com/' + path + '?x').length, 0);
    }
  }
});

test('Cainiao bypasses shared Taobao gateways', () => {
  const urls = [
    'https://cn-acs.m.cainiao.com/gw/mtop.cainiao.guoguo.nbnetflow.ads.index/1.0/',
    'https://netflow-mtop.cainiao.com/gw/mtop.cainiao.guoguo.nbnetflow.ads.batch.show/1.0/',
    'https://guide-acs.m.taobao.com/h5/mtop.cainiao.guoguo.tdwxgateway.ads.show/1.0/',
    'https://guide-acs.m.taobao.com/gw/mtop.cainiao.adx.flyad.getad/1.0/',
  ];
  for (const host of ['acs', 'guide-acs', 'trade-acs']) {
    for (const op of ['cnmd.pickup.ads.show.queryadvertisement', 'cnmd.cnt.netflow.ads.show',
      'cnmd.pickup.ads.reply.replyexpose.batch', 'com.cainiao.pickup.user.queryusergrowthadvertise']) {
      urls.push('https://' + host + '.m.taobao.com/gw/mtop.' + op + '/1.0/');
    }
  }
  for (const url of urls) assert.equal(matching(url).length, 0, url);
});
