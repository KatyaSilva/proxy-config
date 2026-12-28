(function () {
  if ($response.status !== 200) return $done({});
  let root;
  try { root = JSON.parse($response.body); } catch (_) { return $done({}); }
  const data = root?.data;
  if (root?.success !== true || !data || typeof data !== 'object' || Array.isArray(data)) return $done({});

  const path = $request.url.split('?')[0].replace(/\/$/, '');
  let changed = false;
  function clear(key) {
    if (!Array.isArray(data[key]) || !data[key].length) return;
    data[key] = [];
    changed = true;
  }
  if (path.endsWith('/screen_promotion/get_valid_list') && Array.isArray(data.screenPromotionList)) {
    clear('screenPromotionList');
    clear('cacheImageUrl');
  } else if (path.endsWith('/screen_promotion/get') && data.isPromotion === true) {
    data.isPromotion = false;
    changed = true;
  } else if (path.endsWith('/AdgroupData/queryNonmemberAd')) {
    root.data = null;
    changed = true;
  } else if (path.endsWith('/AdgroupData/queryAdgroup')) {
    clear('adgroupDataList');
  } else if (Array.isArray(data.pageModuleVOList)) {
    const keep = data.pageModuleVOList.filter(m => m?.moduleSign !== 'imageAdsModule');
    changed = keep.length !== data.pageModuleVOList.length;
    data.pageModuleVOList = keep;
  }
  $done(changed ? { body: JSON.stringify(root) } : {});
})();
