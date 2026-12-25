(function () {
  if ($response.status !== 200 || typeof $response.body !== 'string') return $done({});
  const path = $request.url.split('?')[0];
  const sdk = path.endsWith('/interface/sdk/sdkad.php');
  const suffix = sdk && $response.body.endsWith('OK') ? 'OK' : '';
  let root;
  try { root = JSON.parse(suffix ? $response.body.slice(0, -2) : $response.body); }
  catch (_) { return $done({}); }
  if (!root || root.error || (root.error_code && root.error_code !== '0') || root.success === false) return $done({});
  let changed = false;
  function update(obj, key, value) {
    if (obj && typeof obj === 'object' && obj[key] !== value) {
      obj[key] = value;
      changed = true;
    }
  }
  const list = value => Array.isArray(value) ? value : [];
  function ad(item) {
    return item?.is_ad === 1 || item?.is_ad === true || item?.readtimetype === 'adMblog' ||
      item?.ads_material_info?.is_ads === true || item?.title_extra_text === '广告' ||
      [item?.mblogtypename, item?.promotion?.recommend, item?.content_auth_info?.content_auth_title]
        .some(label => label === '广告' || label === '热推') ||
      /(^|_)ad(_|$)/.test(item?.promotion?.type || '');
  }
  function clean(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 8) return;
    for (const key of ['data', 'items', 'cards', 'card_group', 'statuses', 'comments', 'mblogs',
      'group', 'groups', 'list', 'feeds', 'messages', 'sections', 'reposts', 'page_info', 'modules']) {
      const rows = obj[key];
      if (Array.isArray(rows)) {
        const keep = rows.filter(row => !(ad(row) || ad(row?.mblog) || ad(row?.data) || ad(row?.status)));
        if (keep.length !== rows.length) update(obj, key, keep);
        for (const row of keep) clean(row, depth + 1);
      } else if (key === 'data' || key === 'page_info') clean(rows, depth + 1);
    }
  }

  if (sdk) {
    if (root.show_push_splash_ad) update(root, 'show_push_splash_ad', false);
    for (const ad of list(root.ads)) {
      update(ad, 'displaytime', 0);
      update(ad, 'allowdaydisplaynum', 0);
    }
  } else if (path.endsWith('/ad/preload')) {
    for (const ad of list(root.ads).concat(list(root.ads?.creatives))) {
      update(ad, 'display_duration', 0);
      update(ad, 'end_time', 1);
    }
  } else if (path.endsWith('/preload/get_ad') || path.endsWith('/wbapplua/wbpullad.lua')) {
    for (const ad of list(root.cached_ad?.ads)) {
      update(ad, 'duration', 0);
      update(ad, 'end_date', 1);
    }
  } else {
    clean(root, 0);
  }
  $done(changed ? { body: JSON.stringify(root) + suffix } : {});
})();
