const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { source, scripts, matching, loadModule, rewrites, maps, run } = require('./collection.cjs');

const STANDALONE_MODULES = [
  'RedPaper_remove_ads',
  'Weibo_remove_ads',
  'Amap_remove_ads',
  'FleaMarket_remove_ads',
  'iQiYi_remove_ads',
  'DiDi_remove_ads',
  'BaiduNetDisk_remove_ads',
  'Soul_remove_ads',
];

test('App module exposes no settings, injected menus, routing overrides or general purpose blocks', () => {
  assert.ok(!/#!arguments|\{\{\{|\$argument|argument=|clean-settings|开关面板|type=cron|IP-CIDR|,DIRECT\b|PROTOCOL,|^.*\[Header Rewrite\]/mi.test(source));
  const apps = source.match(/^#!desc=(.+?)去广告。/m)[1].split('、');
  assert.equal(apps.length, 17);
  assert.ok(!/淘宝|优酷|小红书|微博|weibo|xiaohongshu|RedPaper|youku|tanx\.com|Alibaba\.js|trade-acs/i.test(source));
  assert.ok(!/知乎|瑞幸|酷安|菜鸟|zhihu|luckin|lkcoffee|coolapk|cainiao|cnmd/i.test(source));
  assert.ok(!/高德地图|闲鱼|爱奇艺|滴滴|百度网盘|Soul|amap\.com|goofish\.com|iqiyi\.com|diditaxi\.com|xiaojukeji\.com|pan\.baidu\.com|soulapp\.cn/i.test(source));
  assert.equal(new Set(scripts.map(s => s.name)).size, scripts.length);
  const hosts = source.match(/^hostname = %APPEND% (.+)$/m)[1].split(/,\s*/);
  assert.equal(hosts.length, new Set(hosts).size);
  assert.ok(!hosts.some(host => /(?:alipay|dorangesource|alibabadns|activity\.youku|m-cloud\.zhihu)/.test(host)));
  const files = new Set(scripts.map(s => s.file));
  for (const filename of files) {
    const code = fs.readFileSync(filename, 'utf8');
    assert.doesNotMatch(code, /\$argument|clean-settings|zhihu_|hide_home_|tab_hide_|homePromoCards|tabShortDrama|homeFollow|\$httpClient|\$notification/);
    assert.doesNotMatch(code, /\$persistentStore/);
  }
  for (const name of [...STANDALONE_MODULES, 'Bilibili_remove_ads']) {
    for (const rule of loadModule(name).scripts) files.add(rule.file);
  }
  const scriptsDir = path.join(__dirname, '../Apps');
  for (const file of fs.readdirSync(scriptsDir).filter(f => f.endsWith('.js'))) {
    assert.ok(files.has(path.join(scriptsDir, file)), file + ' has no consumer');
  }
});

test('Original account, payment, search, recommendations, updates and menu endpoints stay outside the module', () => {
  for (const suffix of [
    'activity.youku.com/youku-clean-settings', 'www.zhihu.com/zhihu-clean-settings',
    'api.zhihu.com/people/sidebar_card', 'api.zhihu.com/search/preset_words', 'api.zhihu.com/root/tab/v2',
    'm-cloud.zhihu.com/api/cloud/zhihu/config/all', 'api.zhihu.com/lab/api/config',
    'acs.m.taobao.com/gw/mtop.youku.haidai.lantern.appconfig.get/1.0/',
    'acs.m.taobao.com/gw/mtop.youku.soku.yksearch/1.0/',
    'acs.m.taobao.com/gw/mtop.alibaba.emas.publish.update.get/1.0/',
    'acs.m.taobao.com/gw/mtop.trip.train.homepage/1.0/',
    'acs.m.taobao.com/gw/mtop.trip.search.hotword.rax/1.0/',
    'acs.m.taobao.com/gw/mtop.relationrecommend.wirelessrecommend.recommend/2.0/',
    'guide-acs.m.taobao.com/gw/mtop.guge.guangguang.redpoint/1.0/',
    'mobilegw.alipay.com/mgw.htm', 'mobilegw-sibling.alipay.com/mgw.htm',
    'capi.lkcoffee.com/resource/m/user/alipay/auth', 'capi.lkcoffee.com/resource/m/aigc/showAIButton',
    'capi.lkcoffee.com/resource/m/promotion/giftCard/topPage', 'capi.lkcoffee.com/resource/m/growUp/calendarList',
    'api-user.soulapp.cn/chat/limitInfo', 'api-user.soulapp.cn/teenager/config',
    'api-user.soulapp.cn/mobile/app/version/queryIos', 'api-user.soulapp.cn/v6/planet/config',
    'chat-live.soulapp.cn/chatroom/chatClassifyRoomList', 'ssp.soulapp.cn/api/q',
    'app.dewu.com/api/v1/app/index/ice/purchase-tab/list', 'app.dewu.com/sns-rec/v1/search/hotword-list',
    'api.weibo.cn/2/vote/get_vote_detail?x', 'api.weibo.cn/2/groups/allgroups/v2?x',
    'api.weibo.cn/2/photo/info?x', 'api.weibo.cn/2/friendships/create?x',
    'api.pinduoduo.com/search_hotquery?x', 'api.pinduoduo.com/api/aristotle/order_list_v4?x',
    'api.m.jd.com/client.action?functionId=basicConfig', 'api.m.jd.com/client.action?functionId=startMore',
    'api.gotokeep.com/config/v3/basic?x', 'pan.baidu.com/api/getconfig?x', 'pan.baidu.com/feed/kingkongdistrict?x',
    'as.xiaojukeji.com/ep/as/toggles?x', 'conf.diditaxi.com.cn/homepage/v2/core?x', 'res.xiaojukeji.com/resapi/activity/mget',
    'api.coolapk.com/v6/search?type=hotSearch', 'mp.weixin.qq.com/mp/relatedarticle?x',
    'edith.xiaohongshu.com/api/sns/v1/search/hot_list', 'iface2.iqiyi.com/views_menus/3.0/bottom_theme?x',
    'cards.iqiyi.com/views_home/3.0/qy_home?x', 'acs.m.goofish.com/gw/mtop.taobao.idle.trade.full.info/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idlehome.home.nextfresh/1.0/', 'm5.amap.com/ws/shield/scene/recommend?x',
    'm5.amap.com/ws/shield/frogserver/aocs/updatable/1?x',
    'api.zhihu.com.example.org/topstory/recommend', 'gql.reddit.com.example.org/', 'example.org/?next=mtop.trip.train.homepage',
  ]) assert.equal(matching('https://' + suffix).length, 0, suffix);
});

test('Every local ad replacement has a decodable response and every jq rule preserves unknown shapes', () => {
  assert.ok(maps.length > 0 && rewrites.length > 0);
  const standalone = STANDALONE_MODULES.map(loadModule);
  for (const rule of [...maps, ...standalone.flatMap(m => m.maps)]) {
    if (rule.line.includes('data-type=tiny-gif')) {
      assert.ok(rule.pattern.test('https://ci.xiaohongshu.com/system_config/watermark'));
      continue;
    }
    const [, type, value] = rule.line.match(/data-type=(text|base64) data="(.*)" status-code=200/);
    JSON.parse(type === 'text' ? value : Buffer.from(value, 'base64').toString());
  }
  const input = [null, 3, [], {}, { data: 4 }, { data: { items: 'unknown' } }, { success: false, data: { adList: [1] } }];
  for (const rule of [...rewrites, ...standalone.flatMap(m => m.rewrites)]) {
    const out = spawnSync('jq', ['-c', 'map(' + rule.jq + ')'], { input: JSON.stringify(input), encoding: 'utf8' });
    assert.equal(out.status, 0, rule.line + out.stderr);
    assert.deepEqual(JSON.parse(out.stdout), input, rule.line);
  }
});

test('Every response script fails open on malformed bodies or HTTP errors', () => {
  const allScripts = [
    ...scripts,
    ...loadModule('RedPaper_remove_ads').scripts,
    ...loadModule('Weibo_remove_ads').scripts,
    ...loadModule('Soul_remove_ads').scripts,
  ];
  for (const rule of allScripts.filter(s => s.phase === 'response')) {
    for (const [input, status] of [['not json', 200], [{ data: null }, 500]]) {
      assert.deepEqual(run('https://example.org/unknown', input, { rule, status }), {}, rule.name);
    }
  }
});
