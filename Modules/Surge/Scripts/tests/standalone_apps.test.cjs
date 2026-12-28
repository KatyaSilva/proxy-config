const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { loadModule } = require('./collection.cjs');

const collection = loadModule('App_remove_ads');
const blockAdvertisers = loadModule('BlockAdvertisers');
const amap = loadModule('Amap_remove_ads');
const fleamarket = loadModule('FleaMarket_remove_ads');
const iqiyi = loadModule('iQiYi_remove_ads');
const didi = loadModule('DiDi_remove_ads');
const baidu = loadModule('BaiduNetDisk_remove_ads');
const soul = loadModule('Soul_remove_ads');

const allStandalone = [
  ['Amap_remove_ads', amap],
  ['FleaMarket_remove_ads', fleamarket],
  ['iQiYi_remove_ads', iqiyi],
  ['DiDi_remove_ads', didi],
  ['BaiduNetDisk_remove_ads', baidu],
  ['Soul_remove_ads', soul],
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
  return mod.source.match(/^hostname = %APPEND% (.+)$/m)[1].split(/,\s*/);
}

test('All 6 standalone modules have clean metadata, unique hosts, no DIRECT overrides and zero overlap with App_remove_ads', () => {
  const collectionHosts = new Set(hostsOf(collection));
  for (const [name, mod] of allStandalone) {
    assert.match(mod.source, /^#!name=/m, name);
    assert.match(mod.source, /^#!desc=/m, name);
    assert.match(mod.source, /^#!version=2026\.12\.29/m, name);
    assert.match(mod.source, /^#!homepage=https:\/\/github\.com\/KatyaSilva\/proxy-config$/m, name);
    assert.doesNotMatch(mod.source, /,DIRECT\b/i, name);

    const hosts = hostsOf(mod);
    assert.equal(hosts.length, new Set(hosts).size, name + ' duplicate MITM host');
    for (const host of hosts) {
      assert.ok(!collectionHosts.has(host), `${name} overlaps App_remove_ads MITM host: ${host}`);
    }

    const rewritePatterns = mod.rewrites.map(r => r.line.split(' ')[1]);
    assert.equal(rewritePatterns.length, new Set(rewritePatterns).size, name + ' duplicate Body Rewrite pattern');
  }
  assert.ok(!hostsOf(iqiyi).includes('*.iqiyi.com'));
  assert.ok(hostsOf(soul).includes('chat-live.soulapp.cn'));
  assert.ok(blockAdvertisers.source.includes('47.110.187.87/32'));
  assert.doesNotMatch(soul.source, /^IP-CIDR,\s*47\.110\.187\.87\/32\b/m);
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
  assert.deepEqual(JSON.parse(updatableOut.data.his_input_tip.value), { his_recommend_bangdan: 0, nearby_hotword: { search_detail: 0 } });
  assert.deepEqual(JSON.parse(updatableOut.data.navi_end.value), { keep: true });
  assert.deepEqual(JSON.parse(updatableOut.data.engine_render.value), { fps: 60 });
  assert.equal(JSON.parse(updatableOut.data.detail_config.value).isGoodsShelfPerfV2, 0);
  assert.deepEqual(JSON.parse(updatableOut.data.amap_basemap_config.value), { mapMode: 'std' });
  assert.deepEqual(JSON.parse(updatableOut.data.navi_cloud.value), { keep: 1, end_auto_foot_explore: 0, ExtremelyRecommendCount: 0 });
  assert.deepEqual(JSON.parse(updatableOut.data.taxi.value), {
    recommend_point_optimization: 0,
    recommend_point_service_overview: 0,
    end_point_optimization: 0,
    hitch_way_point_nav_default: 0,
  });
  assert.deepEqual(JSON.parse(updatableOut.data.poi_folder_modules.value), {
    folder_modules: ['evaluateVO'],
    newFolderModules: ['enhanceIMQuestions'],
  });
  assert.deepEqual(JSON.parse(updatableOut.data.favorites_info.value), { nearby_picture_on: 0, nearby_picture_distance: 0 });
  assert.deepEqual(JSON.parse(updatableOut.data.container_isolation.value), { nearby_feed_poi_card_v2_multi_img: 0 });
  assert.deepEqual(JSON.parse(updatableOut.data.nore_rec.value), { recommend: 0 });
  assert.deepEqual(JSON.parse(updatableOut.data.engine_eyrie.value), { ok: 1 });
  assert.deepEqual(JSON.parse(updatableOut.data.WIA.value), { ok: 1 });
  assert.equal(updatableOut.data.brokenJson.value, '{not json');

  assert.deepEqual(
    jqRewrite(amap, 'm5.amap.com/ws/shield/dsp/profile/index/nodefaasv3?x', {
      data: {
        tipData: {},
        wallet: {},
        cardList: [
          { dataKey: 'PromoCard' },
          { dataKey: 'MineNewFootprintCard' },
          { dataKey: 'MineNewBEntranceCardV4', content: { entranceList_1: [{ id: 7 }, { id: 99 }], entranceList_2: [{ id: 14 }, { id: 88 }] } },
        ],
      },
    }),
    {
      data: {
        cardList: [
          { dataKey: 'MineNewFootprintCard' },
          { dataKey: 'MineNewBEntranceCardV4', content: { entranceList_1: [{ id: 7 }], entranceList_2: [{ id: 14 }] } },
        ],
      },
    }
  );

  assert.deepEqual(
    jqRewrite(amap, 'm5.amap.com/ws/shield/scene/recommend?x', {
      data: {
        toolsRecommend: { data: { default: [{ id: 102 }, { id: 999 }] } },
        shadingWords: {
          data: {
            regions: { content: ['quickLink', 'adBanner', 'history', 'searchFind'] },
            modules: { searchFind: { list: [1] }, promoBox: { list: [2] } },
          },
        },
      },
    }),
    {
      data: {
        toolsRecommend: { data: { default: [{ id: 102 }] } },
        shadingWords: {
          data: {
            regions: { content: ['quickLink', 'history', 'searchFind'] },
            modules: { searchFind: { list: [1] } },
          },
        },
      },
    }
  );

  assert.deepEqual(
    jqRewrite(amap, 'sns.amap.com/ws/opc/tools/list?x', {
      data: { category: [{ tools: [{ id: 547 }, { id: '547' }, { id: 100, tips: 'new' }] }] },
    }),
    { data: { category: [{ tools: [{ id: 100 }] }] } }
  );

  assert.deepEqual(
    jqRewrite(amap, 'info.amap.com/ws/c3frontend/af-search/search?x', {
      data: { modules: { quickLink: { data: { list: [{ badge: { text: '热' } }] } } } },
    }),
    { data: { modules: { quickLink: { data: { list: [{ badge: { text: '' } }] } } } } }
  );

  assert.deepEqual(
    jqRewrite(amap, 'm5-zb.amap.com/ws/boss/car/order/content_info?x', {
      data: {
        lubanData: {
          skin: {},
          kingToolBoxBubble: {},
          popup: {},
          kingToolSort: { dataList: [{ biz: { kingToolIdList: ['dache_toolbox_hitch', 'promo_tool'] } }] },
          kingToolBox: { dataList: [{ biz: { id: 'dache_toolbox_chauffeur' } }, { biz: { id: 'promo_tool' } }] },
        },
      },
    }),
    {
      data: {
        lubanData: {
          kingToolSort: { dataList: [{ biz: { kingToolIdList: ['dache_toolbox_hitch'] } }] },
          kingToolBox: { dataList: [{ biz: { id: 'dache_toolbox_chauffeur' } }] },
        },
      },
    }
  );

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
          poiDetailCommonConfig: {
            data: {
              swipeUpPanelConfig: {
                swipeUpPanelTextList: [{ modulesMap: ['wikiInfo'] }, { modulesMap: ['goodsShelfAd'] }],
              },
            },
          },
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
          poiDetailCommonConfig: {
            data: { swipeUpPanelConfig: { swipeUpPanelTextList: [{ modulesMap: ['wikiInfo'] }] } },
          },
        },
      },
    }
  );
});

test('FleaMarket standalone module filters feed ads, search ads, my page and order details', () => {
  for (const path of [
    'acs.m.goofish.com/gw/mtop.taobao.idlecommerce.splash.ads/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idle.user.strategy.list/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idle.item.recommend.list/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idle.local.near.by.corner.info/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idle.item.buy.feeds/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idlemtopsearch.search.shade/1.0/',
    'acs.m.goofish.com/gw/mtop.taobao.idle.playboy.recommend/1.0/',
  ]) {
    assert.equal(fleamarket.matching('https://' + path).length, 1, path);
  }

  assert.deepEqual(
    jqRewrite(fleamarket, 'acs.m.goofish.com/gw/mtop.taobao.idlehome.home.nextfresh/1.0/', {
      data: {
        homeTopList: [{ sectionType: 'kingkongDo' }, { sectionType: 'promo' }],
        sections: [
          { template: { name: 'idlefish_home_new_commodity_card' }, data: { clickParam: { args: { cardType: 'item' } } } },
          { template: { name: 'idlefish_home_new_commodity_card' }, data: { clickParam: { args: { cardType: 'mamaAD' } } } },
          { template: { name: 'banner_card' }, data: { clickParam: { args: { cardType: 'item' } } } },
        ],
      },
    }),
    {
      data: {
        homeTopList: [{ sectionType: 'kingkongDo' }],
        sections: [{ template: { name: 'idlefish_home_new_commodity_card' }, data: { clickParam: { args: { cardType: 'item' } } } }],
      },
    }
  );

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
    jqRewrite(fleamarket, 'acs.m.goofish.com/gw/mtop.idle.user.page.my.adapter/1.0/', {
      data: {
        ability: { promo: 1 },
        container: {
          sections: [
            { template: { name: 'my_fy25_banner' } },
            { template: { name: 'my_fy25_header' }, item: { level: { exContent: { tips: '升级' } }, name: 'user' } },
            {
              template: { name: 'my_fy25_tools' },
              sectionBizCode: 'entry2025',
              item: {
                tool: {
                  exContent: {
                    tools: [[{ exContent: { id: 1 } }, { exContent: { id: 999 } }, { exContent: { id: 5 } }]],
                  },
                },
              },
            },
          ],
        },
      },
    }),
    {
      data: {
        container: {
          sections: [
            { template: { name: 'my_fy25_header' }, item: { name: 'user' } },
            {
              template: { name: 'my_fy25_tools' },
              sectionBizCode: 'entry2025',
              item: { tool: { exContent: { tools: [[{ exContent: { id: 5 } }, { exContent: { id: 1 } }]] } } },
            },
          ],
        },
      },
    }
  );

  assert.deepEqual(
    jqRewrite(fleamarket, 'acs.m.goofish.com/gw/mtop.taobao.idle.trade.full.info/1.0/', {
      data: { components: [{ render: 'orderStatusVO' }, { render: 'recommendBannerVO' }, { render: 'orderInfoVO' }] },
    }),
    { data: { components: [{ render: 'orderStatusVO' }, { render: 'orderInfoVO' }] } }
  );
});

test('iQiYi standalone module merges same-URL rules and prunes ads, tabs and menus', () => {
  for (const path of [
    'iface2.iqiyi.com/control/3.0/init_proxy?x',
    'act.vip.iqiyi.com/interact/api/v2/show?x',
    'iface2.iqiyi.com/ivos/interact/video/data?x',
    'iface2.iqiyi.com/video/3.0/v_interface_proxy?x',
    'iface2.iqiyi.com/views_pop/3.0/pop_control?x',
  ]) {
    assert.equal(iqiyi.matching('https://' + path).length, 1, path);
  }

  assert.deepEqual(
    jqRewrite(iqiyi, 'cards.iqiyi.com/views_home/3.0/qy_home?x', {
      base: { statistics: { ad: 1 }, keep: true },
      cards: [{ alias_name: 'focus' }, { alias_name: 'ad_trueview' }, { alias_name: 'drama' }],
    }),
    { base: { keep: true }, cards: [{ alias_name: 'drama' }] }
  );

  assert.deepEqual(
    jqRewrite(iqiyi, 'cards.iqiyi.com/views_plt/3.0/player_tabs_v2?x', {
      kv_pair: { activity_tab: 'promo', title: '评论' },
      cards: [
        { alias_name: 'play_vip_promotion' },
        { alias_name: 'play_water_fall_like' },
        { alias_name: 'normal', blocks: [{ block_class: 'ad_block' }, { title: 'ok' }] },
      ],
    }),
    { kv_pair: { title: '评论' }, cards: [{ alias_name: 'normal', blocks: [{ title: 'ok' }] }] }
  );

  assert.deepEqual(
    jqRewrite(iqiyi, 'iface2.iqiyi.com/views_menus/3.0/bottom_theme?x', {
      theme_list: [{ id: 1 }],
      cards: [{ items: [{ other: { bottom_tab_type: 'rec' } }, { other: { bottom_tab_type: 'vip' } }, { other: { bottom_tab_type: 'my' } }] }],
    }),
    { cards: [{ items: [{ other: { bottom_tab_type: 'rec' } }, { other: { bottom_tab_type: 'my' } }] }] }
  );

  assert.deepEqual(
    jqRewrite(iqiyi, 'iface2.iqiyi.com/fusion/3.0/common_switch?x', {
      content: {
        resource: { cast_device_ad: 'x', ok: 1 },
        switchs: {
          app_ad: { app_ad_enable: 1, app_ad_duration: 5 },
          ios_tech: { kPreadAdHintSwitch: 1, ad_download: 1 },
          m_qiyi_ios_tech: { KFocusAdVideoPlayTimesIn4G: 3 },
        },
      },
    }),
    {
      content: {
        resource: { ok: 1 },
        switchs: {
          app_ad: { app_ad_enable: 0, app_ad_duration: 0 },
          ios_tech: { kPreadAdHintSwitch: 0, ad_download: 0 },
          m_qiyi_ios_tech: { KFocusAdVideoPlayTimesIn4G: 0 },
        },
      },
    }
  );

  assert.deepEqual(jqRewrite(iqiyi, 'search.video.iqiyi.com/q?x', { code: 'A00000', data: [{ name: '热搜' }] }), { code: 'A00000' });
  assert.deepEqual(
    jqRewrite(iqiyi, 'iface2.iqiyi.com/aggregate/3.0/getMyMenus?x', {
      data: [
        { statistic: { block: 'wd_liebiao_2' } },
        { statistic: { block: 'ok' }, menuList: [{ statistic2: { block: 'wd_liebiao_3' } }] },
        { statistic: { block: 'ok' }, menuList: [{ statistic2: { block: 'settings' } }] },
      ],
    }),
    { data: [{ statistic: { block: 'ok' }, menuList: [{ statistic2: { block: 'settings' } }] }] }
  );
});

test('DiDi standalone module handles merged fast/layout rules, Qingju gateway and toggles', () => {
  for (const path of [
    'res.xiaojukeji.com/resapi/activity/mget',
    'res.xiaojukeji.com/resapi/activity/mget?city=1',
    'daijia.kuaidadi.com/gateway?api=prado.cms.delivery.batch',
    'daijia.kuaidadi.com:443/gateway?api=lj.cos.p.popup',
    'api.udache.com/gulfstream/porsche/v1/pSFCHomePage?x',
    'htwkop-st.xiaojukeji.com/gateway?api=cms.htw.delivery.batch',
    'freight.xiaojukeji.com/gateway?api=freight.d.core.multiDisplayV2',
  ]) {
    assert.equal(didi.matching('https://' + path).length, 1, path);
  }

  assert.deepEqual(
    jqRewrite(didi, 'as.xiaojukeji.com/ep/as/toggles?x', {
      data: [
        { name: 'isUseNetConnectivity', assign: { args: {} } },
        { name: 'tls_pin', assign: { args: { rootca_pin: 1, sni_list: { a: 1 } } } },
      ],
    }),
    { data: [{ name: 'tls_pin', assign: { args: { rootca_pin: 0, sni_list: {} } } }] }
  );

  assert.deepEqual(
    jqRewrite(didi, 'conf.diditaxi.com.cn/homepage/v2/other/fast?x', {
      data: {
        order_cards: { banner: 1 },
        disorder_cards: {
          communicate_card: 1,
          not_login_bottom_bar: 1,
          riding_code_card: 1,
          guess_card: 1,
          scene_list_card: 1,
          car_icon: { data: { icon_info_new_agreement: 1, icon: 'ok' } },
          keep: 1,
        },
      },
    }),
    { data: { disorder_cards: { car_icon: { data: { icon: 'ok' } }, keep: 1 } } }
  );

  assert.deepEqual(
    jqRewrite(didi, 'api.udache.com/gulfstream/porsche/v1/dache_homepage_layout?x', {
      data: {
        instances: {
          dache_main_core_icon: { removeMe: true },
          dache_main_card_1: { keep: true },
          promo_banner: { removeMe: true },
        },
      },
    }),
    { data: { instances: { dache_main_card_1: { keep: true } } } }
  );

  assert.deepEqual(
    jqRewrite(didi, 'htwkop.xiaojukeji.com/gateway?api=hm.fa.querySellCardSummary', {
      errno: 0,
      errmsg: 'ok',
      data: { cards: [1, 2] },
    }),
    { errno: 0, errmsg: 'ok', data: {} }
  );

  assert.deepEqual(
    jqRewrite(didi, 'poi.map.xiaojukeji.com/mapapi/startinfo?api_version=1', { rec_destination: [1], city: 'sh' }),
    { city: 'sh' }
  );
});

test('BaiduNetDisk standalone module blocks ad configs and trims toolbar entries', () => {
  for (const path of [
    'pan.baidu.com/api/getconfig?x',
    'pan.baidu.com/api/getsyscfg?x',
    'pan.baidu.com/api/taskscore/tasklist?x',
    'pan.baidu.com/act/api/activityentry?x',
    'pan.baidu.com/rest/2.0/pcs/adv?x',
    'pan.baidu.com/api/plugin/get?x',
    'pan.baidu.com/recommend/query/list?x',
  ]) {
    assert.equal(baidu.matching('https://' + path).length, 1, path);
  }
  assert.deepEqual(
    jqRewrite(baidu, 'pan.baidu.com/feed/kingkongdistrict?x', {
      data: { data: [{ type: 'novel' }, { type: 'shortplay' }, { type: 'print' }, { type: 'job_hunt' }, { type: 'transfer' }] },
    }),
    { data: { data: [{ type: 'transfer' }] } }
  );
});

test('Soul standalone module covers map-local, rewrite, private chat unlock and UI pruning', () => {
  assert.equal(soul.matching('https://ssp.soulapp.cn/api/q?x').length, 1);
  assert.equal(soul.matching('https://chat-live.soulapp.cn/live/planet/recListV2').length, 1);

  assert.deepEqual(
    jqRewrite(soul, 'api-user.soulapp.cn/teenager/config?x', { status: 'OK', data: { popup: true } }),
    { status: 'OK' }
  );

  assert.deepEqual(
    JSON.parse(soul.run('https://api-user.soulapp.cn/chat/limitInfo', { data: { limit: true, quota: 1 } }).body),
    { data: { limit: false, quota: 1 } }
  );
  assert.deepEqual(soul.run('https://api-user.soulapp.cn/chat/limitInfo', { data: { limit: false } }), {});
  assert.deepEqual(soul.run('https://api-user.soulapp.cn/chat/limitInfo', { success: false, data: { limit: true } }), {});

  assert.deepEqual(
    JSON.parse(soul.run('https://api-user.soulapp.cn/v6/planet/config', {
      data: {
        gameInfo: { gameCards: [{ title: '狼人魅影' }, { title: '语音匹配' }] },
        coreCards: [
          { title: '群聊派对', style: 2 },
          { title: '灵魂匹配', style: 2, secondCards: [{ title: '爆弹喵' }, { title: '语音匹配' }] },
        ],
      },
    }).body),
    {
      data: {
        gameInfo: { gameCards: [{ title: '语音匹配' }] },
        coreCards: [{ title: '灵魂匹配', style: 1, secondCards: [{ title: '语音匹配' }] }],
      },
    }
  );

  assert.deepEqual(
    JSON.parse(soul.run('https://api-user.soulapp.cn/homepage/diamond/position/info', {
      data: [{ code: 'GIFT_WALL' }, { code: 'SHOP' }, { code: 'MY_WALLET' }],
    }).body),
    { data: [{ code: 'MY_WALLET' }] }
  );

  assert.deepEqual(
    JSON.parse(soul.run('https://chat-live.soulapp.cn/chatroom/chatClassifyRoomList', {
      data: { roomList: [{ id: 1 }], keep: true },
    }).body),
    { data: { roomList: [], keep: true } }
  );

  assert.deepEqual(
    JSON.parse(soul.run('https://post.soulapp.cn/v2/post/recSquare/subTabs', {
      data: [{ tabType: 1 }, { tabType: 2 }, { tabType: 6 }, { tabType: 7 }, { tabType: 9 }],
    }).body),
    { data: [{ tabType: 2 }, { tabType: 6 }, { tabType: 7 }] }
  );
});
