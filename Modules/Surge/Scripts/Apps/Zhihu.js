(function () {
  const path = $request.url.split('?')[0];
  if (typeof $response === 'undefined') {
    const slots = JSON.stringify({ ads: [] });
    let payload;
    if (/\/commercial_api\/(?:real_time_)?launch_v2$/.test(path)) {
      payload = { launch: slots, search_eggs: slots };
    } else if (path.endsWith('/banners_v3/app_topstory_banner')) {
      payload = { banner: slots };
    } else if (path.endsWith('/bottom-v2')) {
      payload = { adjson: slots };
    } else if (path.includes('/rhea/qa_ad_card/')) {
      payload = { success: true };
    } else if (path.includes('/commercial_api/') || path.endsWith('/ad-style-service/request')) {
      payload = {};
    } else return $done({});
    return $done({ response: { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload) } });
  }

  if ($response.status !== 200) return $done({});
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!body || body.error || body.success === false) return $done({});
  const types = new Set(['ad', 'advert', 'feed_advert', 'search_advert', 'km_card_ad']);
  function sponsored(item) {
    return item && (types.has(item.type) || item.is_ad === true || item.is_ad === 1 ||
      item.ad_info?.ad_id || item.extra?.ad_info?.ad_id || item.adjson?.ads?.length ||
      item.ad?.ad_id || item.ad === true);
  }

  let changed = false;
  function clean(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (const key of ['data', 'items', 'feeds', 'results', 'comments', 'child_comments']) {
      if (!Array.isArray(obj[key])) continue;
      const kept = obj[key].filter(row => !(sponsored(row) || sponsored(row?.target) || sponsored(row?.object)));
      if (kept.length !== obj[key].length) {
        obj[key] = kept;
        changed = true;
      }
    }
    for (const key of ['ad_info', 'adjson', 'ads']) {
      if (obj[key] != null) {
        delete obj[key];
        changed = true;
      }
    }
  }
  clean(body);
  clean(body.data);
  $done(changed ? { body: JSON.stringify(body) } : {});
})();
