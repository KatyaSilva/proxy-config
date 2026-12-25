const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'App_remove_ads.sgmodule'), 'utf8');
const rules = [...source.matchAll(/^http-response-jq (\S+) '(.*)'$/gm)]
  .map(([, pattern, jq]) => ({ url: new RegExp(pattern.replace(/^\(\?i\)/, ''), 'i'), jq }));
const yh = 'https://api.yonghuivip.com/web/shensuan/ad/getAd';
const sam = 'https://api-sams.walmartmobile.cn/api/v1/sams/';
const promo = sam + 'sams-user/screen_promotion/';
const groups = sam + 'channel/portal/AdgroupData/';

function rewrite(url, ...bodies) {
  const matches = rules.filter(rule => rule.url.test(url));
  assert.equal(matches.length, 1, url);
  const result = spawnSync('jq', ['-c', matches[0].jq], {
    input: bodies.map(body => JSON.stringify(body)).join('\n'), encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  return result.stdout.trim().split('\n').map(line => JSON.parse(line));
}

test('Yonghui removes only the full-screen slot and retains the promotion calendar', () => {
  const ad = { adSpaceCode: 'img_fp_full_screen', adDatas: [{ delaySeconds: 5 }], orderName: 'x' };
  const splash = { success: true, code: 0, data: ad };
  const calendar = { success: true, data: { adSpaceCode: 'focus_fp_calendar', adDataFocusVOs: [{ id: 1 }] } };
  const other = { success: true, data: { ...ad, adSpaceCode: 'unrelated' } };
  assert.deepEqual(rewrite(yh + '?v=1', splash, calendar, other),
    [{ ...splash, data: { ...ad, adDatas: [] } }, calendar, other]);
});

test('Yonghui image rule follows changing sizes without blocking product images', () => {
  const line = source.split('\n').find(s => s.startsWith('URL-REGEX,') && s.includes('img_fp_full_screen'));
  assert.ok(line);
  const pattern = new RegExp(line.match(/^URL-REGEX,"(.+)",REJECT$/)[1]);
  const root = 'http://image.yonghuivip.com/image/shensuan/';
  assert.ok(pattern.test(root + '2-img_fp_full_screen-1125x2500-demo.gif?v=2'));
  assert.ok(pattern.test(root + '20-img_fp_full_screen-750x1334-test.png'));
  assert.ok(!pattern.test(root + '2-focus_fp_calendar-x.jpg'));
  assert.ok(!pattern.test(root + 'product.png?from=2-img_fp_full_screen-1125x2500-demo.gif'));
  assert.ok(!pattern.test(root.replace('.com/', '.com.example/') + '2-img_fp_full_screen-test.gif'));
});

test('Sam clears splash preloads and ad groups without dropping surrounding data', () => {
  const wrap = data => ({ success: true, code: 'OK', data, other: 1 });
  const preload = wrap({ screenPromotionList: [{ id: 1 }], cacheImageUrl: ['ad.gif'], extra: 4 });
  assert.deepEqual(rewrite(promo + 'get_valid_list', preload),
    [wrap({ screenPromotionList: [], cacheImageUrl: [], extra: 4 })]);
  assert.deepEqual(rewrite(promo + 'get?test=1', wrap({ isPromotion: true, extra: 1 })),
    [wrap({ isPromotion: false, extra: 1 })]);
  assert.deepEqual(rewrite(groups + 'queryAdgroup', wrap({ adgroupDataList: [1], other: 3 })),
    [wrap({ adgroupDataList: [], other: 3 })]);
  assert.deepEqual(rewrite(groups + 'queryNonmemberAd', wrap({ id: 1 })), [wrap(null)]);
});

test('Shopping rewrites preserve errors and unexpected response shapes', () => {
  const error = { success: false, data: { adSpaceCode: 'img_fp_full_screen', adDatas: [1],
    screenPromotionList: [1], cacheImageUrl: ['a'], adgroupDataList: [1], isPromotion: true } };
  const inputs = [null, [], 1, {}, error,
    { success: true, data: null }, { success: true, data: 'changed' }];
  for (const url of [yh, promo + 'get', promo + 'get_valid_list', groups + 'queryAdgroup', groups + 'queryNonmemberAd']) {
    assert.deepEqual(rewrite(url, ...inputs), inputs);
  }
  const future = { success: true, data: { adSpaceCode: 'img_fp_full_screen', adDatas: {},
    screenPromotionList: 'unknown', cacheImageUrl: ['keep'], adgroupDataList: 2, isPromotion: 'unknown' } };
  for (const url of [yh, promo + 'get', promo + 'get_valid_list', groups + 'queryAdgroup']) {
    assert.deepEqual(rewrite(url, future), [future]);
  }
});

test('Sam shopping features and similarly named routes stay outside the filters', () => {
  const untouched = ['configuration/personCenterEntrance/query', 'trade/order/getOftenBuyGoods',
    'goods-portal/spu/searchRecommendPool', 'configuration/appVersionUpdate/getAppVersionUpdateInfo',
    'configuration/portal/beUpdate', 'channel/portal/AdgroupData/queryUserActivityTask',
    'sams-user/window/getGoUpPlus', 'sams-user/membership/one_card_popup'];
  for (const url of [...untouched.map(p => sam + p), promo + 'getOther', groups + 'queryAdgroupTask',
    yh + 'Extra', yh.replace('vip.com/', 'vip.com.example/')]) {
    assert.ok(!rules.some(rule => rule.url.test(url)), url);
  }
  const hosts = source.match(/^hostname = %APPEND% (.+)$/m)[1].split(/,\s*/);
  for (const host of ['api.yonghuivip.com', 'api-sams.walmartmobile.cn']) {
    assert.equal(hosts.filter(item => item === host).length, 1);
  }
});
