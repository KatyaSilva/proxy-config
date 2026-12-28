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

  const ARG_KEYS = ['hide_home_hotitem', 'hide_home_hotshow', 'hide_home_movie_coming'];

  function toBool(v, def) {
    if (v === undefined || v === null || v === '') return def;
    if (typeof v === 'boolean') return v;
    const s = String(v).toLowerCase().trim();
    return s === 'true' || s === '1' || s === 'yes' || s === 'on';
  }

  function parseArgs() {
    const cfg = {};
    for (const k of ARG_KEYS) cfg[k] = true;
    if (typeof $argument === 'undefined' || $argument === null) return cfg;
    if (Array.isArray($argument)) {
      for (let i = 0; i < ARG_KEYS.length && i < $argument.length; i++) {
        cfg[ARG_KEYS[i]] = toBool($argument[i], true);
      }
      return cfg;
    }
    if (typeof $argument === 'object') {
      for (const k of ARG_KEYS) {
        if (k in $argument) cfg[k] = toBool($argument[k], true);
      }
      return cfg;
    }
    if (typeof $argument === 'string') {
      const t = $argument.trim();
      if (t.startsWith('[') && t.endsWith(']')) {
        const parts = t.slice(1, -1).split(',');
        for (let i = 0; i < ARG_KEYS.length && i < parts.length; i++) {
          cfg[ARG_KEYS[i]] = toBool(parts[i].trim().replace(/^["']|["']$/g, ''), true);
        }
        return cfg;
      }
      if (t.includes('=')) {
        for (const pair of t.split('&')) {
          const idx = pair.indexOf('=');
          if (idx > 0) {
            const k = decodeURIComponent(pair.slice(0, idx).trim());
            const v = decodeURIComponent(pair.slice(idx + 1).trim());
            if (k in cfg) cfg[k] = toBool(v, true);
          }
        }
      }
    }
    return cfg;
  }

  const CFG = parseArgs();

  function dropArray(obj, key) {
    if (obj && Array.isArray(obj[key]) && obj[key].length > 0) {
      obj[key] = [];
      changed = true;
    }
  }

  if (url.includes('mtop.damai.wireless.home.welcome')) {
    if (data && data.adList) {
      delete data.adList;
      changed = true;
    }
  }

  if (url.includes('mtop.damai.mec.popup.get')) {
    if (data && data.show) {
      delete data.show;
      changed = true;
    }
  }

  if (url.includes('mtop.alibaba.emas.publish.update.get')) {
    let isDamai = false;
    if (data && Array.isArray(data.updateInfo)) {
      for (const it of data.updateInfo) {
        if (String(it?.applicationId) === '60529' || String(it?.productId) === '133') {
          isDamai = true;
          break;
        }
      }
    }
    if (isDamai) {
      if (data.hasUpdate !== false) {
        data.hasUpdate = false;
        changed = true;
      }
      if (data.updateInfo) {
        delete data.updateInfo;
        changed = true;
      }
    }
  }

  if (url.includes('mtop.damai.wireless.user.my.content.get')) {
    if (data) {
      if (data.banner) { delete data.banner; changed = true; }
      if (data.performFilmVip) { delete data.performFilmVip; changed = true; }
    }
  }

  if (url.includes('mtop.damai.wireless.mypage.feed')) {
    if (data) {
      if (data.feedCard) { delete data.feedCard; changed = true; }
      if (data.hasNext !== false) { data.hasNext = false; changed = true; }
    }
  }

  if (url.includes('mtop.damai.wireless.content.my.list')) {
    if (data && data.card) {
      delete data.card;
      changed = true;
    }
  }

  if (url.includes('mtop.damai.search.pioneer.page.get')) {
    if (data) {
      if (data.mightLike) { delete data.mightLike; changed = true; }
      if (data.rankInfo) { delete data.rankInfo; changed = true; }
    }
  }

  if (url.includes('mtop.damai.search.tips.get')) {
    if (data && data.result) {
      delete data.result;
      changed = true;
    }
  }

  if (url.includes('mtop.damai.wireless.ai.pageconfig')) {
    if (data) {
      if (data.enable !== 'false') { data.enable = 'false'; changed = true; }
      if (data.aiLottieUrl) { delete data.aiLottieUrl; changed = true; }
    }
  }

  if (url.includes('mtop.damai.mec.aristotle.get')) {
    const pageData = data && data.data;
    if (pageData && pageData.top && typeof pageData.top === 'object') {
      for (const key of ['aiUrl', 'aiLottieUrl', 'aiLottieAmbientUrl']) {
        if (pageData.top[key]) { delete pageData.top[key]; changed = true; }
      }
      if (Array.isArray(pageData.top.keywords)) {
        delete pageData.top.keywords;
        changed = true;
      }
    }

    const BLACK = new Set([
      'dm_pioneer_home_pf_broadcast_with_wantcount',
      'dm_pioneer_function_area_with_city_rank',
      'dm_home_supper_banner',
      'dm_pioneer_home_feed',
      'dm_channel_member_profit',
      'dm_channel_commom_banner',
      'dm_pioneer_category_task',
      'dm_pioneer_banner_card',
      'dm_pier_movie_marketing_card',
      'dm_pier_movie_recommend_card',
      'dm_pier_movie_preview',
      'dm_pier_movie_feed',
      'dm_artiste_feed',
    ]);

    if (CFG.hide_home_hotitem) BLACK.add('pioneer_home_hotitem_v2');
    if (CFG.hide_home_hotshow) {
      BLACK.add('pioneer_home_hotshow_v2');
      BLACK.add('dm_hkmo_hot_movie');
    }
    if (CFG.hide_home_movie_coming) BLACK.add('dm_pier_movie_recommmend_show');

    function prune(list) {
      const out = [];
      for (const node of list || []) {
        if (!node || typeof node !== 'object') {
          out.push(node);
          continue;
        }
        const comp = node.data && node.data.componentId;
        if (comp && BLACK.has(comp)) {
          changed = true;
          continue;
        }
        if (Array.isArray(node.nodes)) {
          node.nodes = prune(node.nodes);
          if (node.nodes.length === 0 && !comp) {
            changed = true;
            continue;
          }
        }
        out.push(node);
      }
      return out;
    }

    if (data && Array.isArray(data.nodes)) {
      data.nodes = prune(data.nodes);
    }
  }

  if (url.includes('mtop.film.')) {
    if (data && typeof data === 'object') {
      dropArray(data, 'adList');
      dropArray(data, 'advList');
      dropArray(data, 'preloadAdvList');
    }
  }

  $done(changed ? { body: JSON.stringify(root) } : {});
})();
