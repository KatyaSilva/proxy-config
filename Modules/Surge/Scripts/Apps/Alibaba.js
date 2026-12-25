(function () {
  const url = $request.url.split('?')[0];
  const youku = url.includes('/mtop.youku.') || url.includes('//ups.youku.com/');
  const cainiao = url.includes('/mtop.cainiao.');

  if (typeof $response === 'undefined') {
    let payload;
    if (url.includes('//yk-ssp.ad.youku.com/')) {
      if (url.endsWith('/yk/exp.json')) return $done({ response: { status: 200, body: 'ok' } });
      if (url.includes('/uts/v1/')) payload = { attr: 0, seats: [], reqid: '0' };
      else if (url.endsWith('/dot/video')) payload = { VID: 0, ITEM: [] };
      else payload = { VAL: [], VER: '3.0', REQID: '0' };
    } else if (cainiao) {
      const fly = url.includes('.flyad.getad');
      payload = {
        api: fly ? 'mtop.cainiao.adx.flyad.getad' : 'mtop.cainiao.guoguo.nbnetflow.ads.index.cn',
        data: { result: fly ? { flyAdList: [] } : [] }, ret: ['SUCCESS::调用成功'], v: '1.0',
      };
    } else return $done({});
    return $done({ response: { status: 200, body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } } });
  }

  if ($response.status !== 200) return $done({});
  let root;
  try { root = JSON.parse($response.body); } catch (_) { return $done({}); }
  const data = root?.data;
  if (!data || typeof data !== 'object' || root.success === false || root.error ||
      (Array.isArray(root.ret) && root.ret.some(item => /^FAIL/.test(item)))) return $done({});

  let changed = false;
  function remove(obj, key) {
    if (obj && typeof obj === 'object' && obj[key] != null) {
      delete obj[key];
      changed = true;
    }
  }
  function filter(obj, key, isAd) {
    if (!Array.isArray(obj?.[key])) return;
    const keep = obj[key].filter(item => !isAd(item));
    if (keep.length !== obj[key].length) {
      obj[key] = keep;
      changed = true;
    }
  }
  const flag = value => [1, '1', true, 'true'].includes(value);
  const sponsored = item => flag(item?.isAd) || flag(item?.data?.isAd) || item?.data?.adParam ||
    item?.data?.ADSOURCE || item?.data?.appleAdData || item?.data?.DSPNAME === '广告' ||
    /AD_COMPONENT|AD_ASCYN|uc_ad_deliver|EFFECT_AD/.test(item?.typeName || '');

  if (youku) {
    if (url.includes('/ups/qget.json') || url.includes('/mtop.youku.play.ups.appinfo.get/')) {
      function playback(item) {
        if (Array.isArray(item)) return item.forEach(playback);
        if (!item || typeof item !== 'object') return;
        for (const key of ['ad', 'ykad']) {
          remove(item, key);
          remove(item.data, key);
        }
        if (item.main) playback(item.main);
      }
      playback(data);
    } else if (url.includes('/mtop.youku.pisp.scripts.get/')) {
      filter(data.data, 'groupList', group => group?.groupName === '广告' || sponsored(group));
      if (Array.isArray(data.data?.groupList)) {
        for (const group of data.data.groupList) filter(group, 'instanceList', sponsored);
      }
      filter(data.data, 'scriptList', sponsored);
    } else {
      function clean(node) {
        if (!node || typeof node !== 'object') return;
        remove(node.data, 'appleAdData');
        filter(node.data?.ykAdConfigs, 'configs', () => true);
        filter(node.data, 'indexPositionResult', sponsored);
        filter(node, 'nodes', sponsored);
        if (Array.isArray(node.nodes)) node.nodes.forEach(clean);
      }
      clean(data);
      for (const page of Object.values(data)) clean(page?.data);
    }
  } else if (cainiao) {
    function cleanSlot(parent, key, slot) {
      filter(parent, key, row => {
        const id = String(row?.pitId ?? slot);
        if (id === '2834' || id === '1334') return false;
        const material = row?.materialContentMapper;
        if (material?.adxContentTag === 'invalid_preloaded_ads') return false;
        if (id === '553' && material?.forbidSplashAdInfo && typeof material.forbidSplashAdInfo === 'object') {
          if (material.forbidSplashAdInfo.forbid !== 'true') {
            material.forbidSplashAdInfo.forbid = 'true';
            changed = true;
          }
          return false;
        }
        return sponsored(row) || row?.adId || material?.adId || id === '553';
      });
    }
    filter(data, 'adList', () => true);
    cleanSlot(data, 'result');
    if (data.result && typeof data.result === 'object' && !Array.isArray(data.result)) {
      for (const key of Object.keys(data.result)) cleanSlot(data.result, key, key.split('#')[0]);
    }
  } else {
    function marketing(section) {
      const log = section?.args?.utLogMapEdge;
      return flag(log?.x_ad) || log?.feedsType === 'MARKET_ACTIVITY' || sponsored(section) ||
        /(?:^|_)(?:ad|brand_banner|marketing_card)(?:_|$)/i.test(section?.sectionBizCode || '');
    }
    function home(page) {
      if (!page || typeof page !== 'object') return;
      filter(page, 'sections', marketing);
      filter(page, 'sectionList', marketing);
      filter(page, 'homePagePopDatas', () => true);
      filter(page.topViewSplashSection, 'sections', () => true);
      filter(page.topViewSplashSection, 'sectionList', () => true);
    }
    home(data);
    for (const container of Object.values(data.containers || {})) {
      home(container);
      home(container?.base);
      home(container?.delta);
    }
  }
  $done(changed ? { body: JSON.stringify(root) } : {});
})();
