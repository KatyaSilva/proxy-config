const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { loadModule } = require('./collection.cjs');

const blockAdvertisers = loadModule('BlockAdvertisers');
const amap = loadModule('Amap_remove_ads');
const fleamarket = loadModule('FleaMarket_remove_ads');
const iqiyi = loadModule('iQiYi_remove_ads');
const didi = loadModule('DiDi_remove_ads');
const baidu = loadModule('BaiduNetDisk_remove_ads');
const soul = loadModule('Soul_remove_ads');
const reddit = loadModule('Reddit_remove_ads');
const hupu = loadModule('Hupu_remove_ads');
const umetrip = loadModule('Umetrip_remove_ads');
const dewu = loadModule('Dewu_remove_ads');
const wxoa = loadModule('WeChat_Official_Accounts_remove_ads');
const mailmaster = loadModule('MailMaster_remove_ads');
const pdd = loadModule('PinDuoDuo_remove_ads');
const quark = loadModule('Quark_remove_ads');
const jd = loadModule('JD_remove_ads');
const railway = loadModule('12306_remove_ads');
const keep = loadModule('Keep_remove_ads');
const qqmusic = loadModule('QQMusic_remove_ads');
const ths = loadModule('TongHuaShun_remove_ads');
const yonghui = loadModule('YongHui_remove_ads');

const all20 = [
  amap, fleamarket, iqiyi, didi, baidu, soul,
  reddit, hupu, umetrip, dewu, wxoa, mailmaster, pdd, quark, jd, railway, keep, qqmusic, ths, yonghui,
];

function jqRewrite(mod, url, body) {
  const matches = mod.matching('https://' + url);
  assert.equal(matches.length, 1, url);
  assert.ok(matches[0].jq, url);
  const result = spawnSync('jq', ['-c', matches[0].jq], {
    input: JSON.stringify(body),
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  return JSON.parse(result.stdout);
}

function hostsOf(mod) {
  const m = mod.source.match(/^hostname = %APPEND% (.+)$/m);
  return m ? m[1].split(/,\s*/) : [];
}

test('All 20 standalone app modules have clean metadata, #!category=去广告 and no DIRECT overrides', () => {
  for (const mod of all20) {
    assert.match(mod.source, /^#!name=/m, mod.name);
    assert.match(mod.source, /^#!desc=/m, mod.name);
    assert.match(mod.source, /^#!category=去广告$/m, mod.name);
    assert.match(mod.source, /^#!version=2026\.12\.29/m, mod.name);
    assert.match(mod.source, /^#!homepage=https:\/\/github\.com\/KatyaSilva\/proxy-config$/m, mod.name);
    assert.doesNotMatch(mod.source, /,DIRECT\b/i, mod.name);
  }
  assert.ok(!hostsOf(iqiyi).includes('*.iqiyi.com'));
  assert.ok(hostsOf(soul).includes('chat-live.soulapp.cn'));
  assert.ok(blockAdvertisers.source.includes('47.110.187.87/32'));
  assert.doesNotMatch(soul.source, /^IP-CIDR,\s*47\.110\.187\.87\/32\b/m);
  assert.doesNotMatch(qqmusic.source, /^DOMAIN,\s*tmead(?:bak)?\.y\.qq\.com\b/m);
});

test('Amap standalone module strips config ads, sub-JSON configs, UI clutter and POI shelves', () => {
  for (const path of [
    'm5.amap.com/ws/valueadded/alimama/splash_screen?x',
    'm5.amap.com/ws/faas/amap-navigation/main-page-assets?x',
    'm5.amap.com/ws/faas/amap-navigation/main-page-aiqs?x',
    'ai.amap.com/v1/ai_rec/home_qs?x',
    'm5-zb.amap.com/ws/promotion-web/resource?x',
    'm5-zb.amap.com/ws/promotion-web/resource/home?x',
    'm5.amap.com/ws/info_bff/rankingCard?x',
    'm5.amap.com/ws/shield/search_business/process/marketingOperationStructured?x',
  ]) {
    assert.equal(amap.matching('https://' + path).length, 1, path);
  }

  const updatableOut = jqRewrite(amap, 'm5.amap.com/ws/shield/frogserver/aocs/updatable/1?x', {
    data: {
      splashscreen: 1,
      '920bestwishes': 1,
      custom_consult: 1,
      widget_guide: 1,
      wallet: 1,
      keepMe: 'ok',
      sportsGroupConfig: { value: JSON.stringify({ group_banner: 'ad', stay: 1 }) },
      his_input_tip: { value: JSON.stringify({ channel_zhitiao: 1, his_recommend_bangdan: 1, nearby_hotword: { search_detail: 1 } }) },
      navi_end: { value: JSON.stringify({ operator_btns: [1], keep: true }) },
      engine_render: { value: JSON.stringify({ can_show_advert: 1, advert_note_num: 2, fps: 60 }) },
      detail_config: { value: JSON.stringify({ shelf_coupon_refresh: 1, isGoodsShelfPerfV2: 1, NearbySearchOptimization: 1 }) },
      amap_basemap_config: { value: JSON.stringify({ splash: 1, '2024greetingTofireworks': 1, mapMode: 'std' }) },
      navi_cloud: { value: JSON.stringify({ QQMusicVipText: 'x', end_auto_foot_explore: 1, ExtremelyRecommendCount: 5, keep: 1 }) },
      taxi: { value: JSON.stringify({ denghuo_ad: 1, 'vip-h5': 1, recommend_point_optimization: 1, end_point_optimization: 1 }) },
      poi_folder_modules: { value: JSON.stringify({ folder_modules: ['evaluateVO', 'promoShelf'], newFolderModules: ['enhanceIMQuestions', 'ads'] }) },
      favorites_info: { value: JSON.stringify({ nearby_picture_on: 1, nearby_picture_distance: 500 }) },
      container_isolation: { value: JSON.stringify({ nearby_feed_poi_card_v2_multi_img: 1 }) },
      nore_rec: { value: JSON.stringify({ recommend: 1 }) },
      engine_eyrie: { value: JSON.stringify({ poi_area_bubble: 1, ok: 1 }) },
      WIA: { value: JSON.stringify({ orgGuideVideoConfig: 1, ok: 1 }) },
      brokenJson: { value: '{not json' },
    },
  });
  assert.equal(updatableOut.data.keepMe, 'ok');
  for (const gone of ['splashscreen', '920bestwishes', 'custom_consult', 'widget_guide', 'wallet']) {
    assert.equal(gone in updatableOut.data, false, gone);
  }
  assert.deepEqual(JSON.parse(updatableOut.data.sportsGroupConfig.value), { stay: 1 });
  assert.deepEqual(JSON.parse(updatableOut.data.poi_folder_modules.value), {
    folder_modules: ['evaluateVO'],
    newFolderModules: ['enhanceIMQuestions'],
  });
  assert.equal(updatableOut.data.brokenJson.value, '{not json');

  assert.deepEqual(
    jqRewrite(amap, 'info.amap.com/ws/shield/search/poi/detail?x', {
      data: {
        regions: { main: ['baseInfo', 'goodsShelfAd', 'combineReviews'] },
        meta: { half_hidden_modules: ['goodsShelfAd', 'wikiInfo'] },
        modules: {
          baseInfo: { data: { name: '店名', user: { userLocRgeo: 1, homeInfo: 2, companyInfo: 3, keep: 4 } } },
          goodsShelfAd: { data: { promo: true } },
          combineReviews: { data: { write_comment: { btnRightTag: '领券', title: '写评价赢好礼', keep: true } } },
          anchor: { data: { items: [{ anchor: ['combineReviews'] }, { anchor: ['goodsShelfAd'] }] } },
        },
      },
    }),
    {
      data: {
        regions: { main: ['baseInfo', 'combineReviews'] },
        meta: { half_hidden_modules: ['wikiInfo'] },
        modules: {
          baseInfo: { data: { name: '店名', user: { keep: 4 } } },
          combineReviews: { data: { write_comment: { keep: true } } },
          anchor: { data: { items: [{ anchor: ['combineReviews'] }] } },
        },
      },
    }
  );
});

test('FleaMarket, iQiYi, DiDi, BaiduNetDisk and Soul standalone modules filter ads and prune UI', () => {
  assert.deepEqual(
    jqRewrite(fleamarket, 'g-acs.m.goofish.com/gw/mtop.taobao.idlemtopsearch.search/1.0/', {
      data: {
        resultPrefixBar: { text: '红包' },
        resultList: [
          { data: { item: { main: { exContent: { dislikeFeedback: { clickParam: { args: { bizType: 'ad' } } } } } } } },
          { data: { title: '真实商品' } },
        ],
      },
    }),
    { data: { resultList: [{ data: { title: '真实商品' } }] } }
  );

  assert.deepEqual(
    jqRewrite(iqiyi, 'iface2.iqiyi.com/views_menus/3.0/bottom_theme?x', {
      theme_list: [{ id: 1 }],
      cards: [{ items: [{ other: { bottom_tab_type: 'rec' } }, { other: { bottom_tab_type: 'vip' } }, { other: { bottom_tab_type: 'my' } }] }],
    }),
    { cards: [{ items: [{ other: { bottom_tab_type: 'rec' } }, { other: { bottom_tab_type: 'my' } }] }] }
  );

  assert.deepEqual(
    jqRewrite(didi, 'api.udache.com/gulfstream/porsche/v1/dache_homepage_layout?x', {
      data: { instances: { dache_main_core_icon: { remove: true }, dache_main_card_1: { keep: true }, promo: { remove: true } } },
    }),
    { data: { instances: { dache_main_card_1: { keep: true } } } }
  );

  assert.deepEqual(
    jqRewrite(baidu, 'pan.baidu.com/feed/kingkongdistrict?x', {
      data: { data: [{ type: 'novel' }, { type: 'shortplay' }, { type: 'transfer' }] },
    }),
    { data: { data: [{ type: 'transfer' }] } }
  );

  assert.deepEqual(
    JSON.parse(soul.run('https://api-user.soulapp.cn/chat/limitInfo', { data: { limit: true, quota: 1 } }).body),
    { data: { limit: false, quota: 1 } }
  );
  assert.deepEqual(
    JSON.parse(soul.run('https://post.soulapp.cn/v2/post/recSquare/subTabs', {
      data: [{ tabType: 1 }, { tabType: 2 }, { tabType: 6 }, { tabType: 7 }],
    }).body),
    { data: [{ tabType: 2 }, { tabType: 6 }, { tabType: 7 }] }
  );
});

test('Reddit standalone module filters ads and clears NSFW prompt flags', () => {
  const input = {
    commentsPageAds: [1],
    edges: [
      { node: { isNsfw: true, isNsfwMediaBlocked: true, isNsfwContentShown: false, cells: [{ name: 'post' }] } },
      { node: { adPayload: {} } },
      { node: { __typename: 'AdPost' } },
      { node: { cells: [{ __typename: 'AdMetadataCell' }] } },
      { node: { isAdPost: true } },
    ],
  };
  assert.deepEqual(jqRewrite(reddit, 'gql.reddit.com/', input), {
    commentsPageAds: [],
    edges: [{ node: { isNsfw: false, isNsfwMediaBlocked: false, isNsfwContentShown: true, cells: [{ name: 'post' }] } }],
  });
});

test('WeChat OA, MailMaster, PinDuoDuo, Quark, JD, 12306, Keep, TongHuaShun and YongHui standalone modules work as expected', () => {
  assert.equal(wxoa.matching('https://mp.weixin.qq.com/mp/getappmsgad?x').length, 1);
  assert.equal(wxoa.matching('https://mp.weixin.qq.com/mp/relatedsearchword?x').length, 1);

  assert.deepEqual(
    jqRewrite(mailmaster, 'appconf.mail.163.com/mailmaster/api/page/v2/conf.do', {
      data: { functionOperatorInfoList: [1], memberOperator: 1, activityTabInfoList: [1], keep: true },
    }),
    { data: { keep: true } }
  );
  assert.deepEqual(
    jqRewrite(mailmaster, 'appconf.mail.163.com/mailmaster/api/config/function.do', {
      data: {
        config: [
          { functionName: 'Function-AD' },
          { functionName: 'tools', result: { tools: [{ name: '邮件追踪' }, { name: '推广工具' }, { name: '替身邮箱' }] } },
        ],
      },
    }),
    { data: { config: [{ functionName: 'tools', result: { tools: [{ name: '邮件追踪' }, { name: '替身邮箱' }] } }] } }
  );

  assert.deepEqual(
    jqRewrite(pdd, 'api.pinduoduo.com/api/alexa/homepage/hub?x', {
      result: {
        dy_module: { irregular_banner_dy: 1, keep: 2 },
        icon_set: [1],
        search_bar_hot_query: [1],
        bottom_tabs: [{ link: 'index.html' }, { link: 'video.html' }, { link: 'personal.html' }],
        all_top_opts: [{ name: '推荐', image: 'x', selected_image: 'y', width: 10, height: 10 }],
      },
    }),
    {
      result: {
        dy_module: { keep: 2 },
        bottom_tabs: [{ link: 'index.html' }, { link: 'personal.html' }],
        all_top_opts: [{ name: '推荐' }],
      },
    }
  );
  assert.deepEqual(
    jqRewrite(pdd, 'api.pinduoduo.com/api/aristotle/order_list_v4?x', {
      orders: [{ order_buttons: [{ name: '确认收货', order_growth_tip: '拼单返现' }] }],
    }),
    { orders: [{ order_buttons: [{ name: '确认收货' }] }] }
  );

  assert.deepEqual(
    jqRewrite(quark, 'open-cms-api.quark.cn/open-cms?x', {
      result: {
        cms_homepage_push_banner_config: {},
        'quark-countdown-2025': {},
        cms_user_center_welfare_farm_entry_config: {},
        keep_core: 'yes',
      },
    }),
    { result: { keep_core: 'yes' } }
  );
  assert.equal(quark.matching('https://stars.shuqireader.com/kkios/render/load/resource/app').length, 1);

  assert.deepEqual(
    jqRewrite(jd, 'api.m.jd.com/client.action?functionId=basicConfig&os=ios', {
      data: {
        JDMessage: { socketmonitor: { isSocketEstablishedAhead: 1, isSocketReport: 1 } },
        JDHttpToolKit: { httpdns: { httpdns: 1 } },
      },
    }),
    {
      data: {
        JDMessage: { socketmonitor: { isSocketEstablishedAhead: 0, isSocketReport: 0 } },
        JDHttpToolKit: { httpdns: { httpdns: 0 } },
      },
    }
  );
  assert.equal(jd.matching('https://api.m.jd.com/client.action?functionId=searchBoxWord').length, 1);

  assert.deepEqual(
    jqRewrite(railway, 'ad.12306.cn/ad/ser/getAdList', { materialsList: [1], advertParam: {}, trace: 8 }),
    { trace: 8 }
  );

  assert.deepEqual(
    jqRewrite(keep, 'api.gotokeep.com/config/v3/basic?x', {
      data: {
        bottomBarControl: { tabs: [{ tabType: 'home' }, { tabType: 'mall' }, { tabType: 'personal' }] },
        homeTabs: [{ type: 'socialTab' }, { type: 'shopTab' }, { type: 'union_feed_route' }],
      },
    }),
    {
      data: {
        bottomBarControl: { tabs: [{ tabType: 'home' }, { tabType: 'personal' }] },
        homeTabs: [{ type: 'socialTab' }, { type: 'union_feed_route' }],
      },
    }
  );
  assert.deepEqual(
    jqRewrite(keep, 'api.gotokeep.com/twins/v4/feed/entryDetail?x', { ok: true, data: { related: [1] } }),
    { ok: true, data: {} }
  );

  assert.deepEqual(
    jqRewrite(ths, 'recommend.10jqka.com.cn/app/discover/api/v1/recommend', {
      data: [{ id: 1, info: { subject: 'news' } }, { id: 2, info: { subject: 'ad' } }],
      total: 200,
    }),
    { data: [{ id: 1, info: { subject: 'news' } }], total: 200 }
  );

  assert.deepEqual(
    jqRewrite(yonghui, 'api.yonghuivip.com/web/shensuan/ad/getAd?v=1', {
      success: true,
      data: { adSpaceCode: 'img_fp_full_screen', adDatas: [{ id: 1 }] },
    }),
    { success: true, data: { adSpaceCode: 'img_fp_full_screen', adDatas: [] } }
  );
  assert.deepEqual(
    jqRewrite(yonghui, 'api.yonghuivip.com/web/shensuan/ad/getAd?v=1', {
      success: true,
      data: { adSpaceCode: 'focus_fp_calendar', adDatas: [{ id: 1 }] },
    }),
    { success: true, data: { adSpaceCode: 'focus_fp_calendar', adDatas: [{ id: 1 }] } }
  );
  assert.equal(yonghui.matching('https://api.yonghuivip.com/api/fp/homepage/pop?x').length, 1);
  assert.equal(hupu.matching('https://games.mobileapi.hupu.com/3/9.2.15/bplapi/banner/getLocationBanners').length, 1);
  assert.equal(umetrip.matching('https://oss.umetrip.com/fs/advert/polite?x').length, 1);
  assert.equal(dewu.matching('https://app.dewu.com/api/v1/app/advertisement/banner').length, 1);
});
