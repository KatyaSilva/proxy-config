(function () {
  'use strict';
  if (typeof $response === 'undefined' || !$response || $response.status !== 200 || !$response.body) {
    return $done({});
  }

  let root;
  try { root = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!root || typeof root !== 'object' || root.success === false || root.error) return $done({});

  const url = ($request && $request.url) ? $request.url : '';
  const data = root.data;
  let changed = false;

  if (url.includes('searchTextConf/queryList') || url.includes('hotwordsStore/queryList')) {
    if (Array.isArray(data) && data.length > 0) {
      root.data = [];
      changed = true;
    }
  }

  if (url.includes('searchRankGroup/getOneGroup')) {
    if (data && Array.isArray(data.moduleList) && data.moduleList.length > 0) {
      data.moduleList = [];
      changed = true;
    }
  }

  if (url.includes('getUserGoodsConfiguration')) {
    if (data && Array.isArray(data.goodsInfo) && data.goodsInfo.length > 0) {
      data.goodsInfo = [];
      changed = true;
    }
  }

  if (url.includes('batchGetDiscoverModuleData')) {
    // 发现页仅移除明确广告模块，保留会员说/晒图等内容。
    if (data && Array.isArray(data.pageModuleVOList)) {
      const next = data.pageModuleVOList.filter(m => m?.moduleSign !== 'imageAdsModule');
      if (next.length !== data.pageModuleVOList.length) {
        data.pageModuleVOList = next;
        changed = true;
      }
    }
  }

  if (
    url.includes('sams-user/window/get') ||
    url.includes('AdgroupData/queryNonmemberAd') ||
    url.includes('member_guide/pop_up') ||
    url.includes('membership/one_card_popup') ||
    url.includes('get_save_money_pop')
  ) {
    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      root.data = null;
      changed = true;
    }
  }

  if (url.includes('getPageModuleData') || url.includes('homePageRecommendByLocation')) {
    if (data && Array.isArray(data.pageModuleVOList)) {
      const BLACK = new Set(['imageAdsModule', 'rankTopModule']);
      const next = data.pageModuleVOList.filter(m => !BLACK.has(m?.moduleSign));
      if (next.length !== data.pageModuleVOList.length) {
        data.pageModuleVOList = next;
        changed = true;
      }
      for (const m of next) {
        const cats = Array.isArray(m?.renderContent?.categories) ? m.renderContent.categories : null;
        if (!cats) continue;
        for (const cat of cats) {
          const cc = cat?.categoryContent;
          if (cc && Array.isArray(cc.originalItemList) && cc.originalItemList.length > 0) {
            cc.originalItemList = [];
            changed = true;
          }
        }
      }
    }
  }

  $done(changed ? { body: JSON.stringify(root) } : {});
})();
