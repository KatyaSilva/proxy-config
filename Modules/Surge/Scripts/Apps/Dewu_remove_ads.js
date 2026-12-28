(function () {
  'use strict';
  if ($response.status !== 200 || !$response.body) return $done({});
  const url = $request.url || '';
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!body || typeof body !== 'object' || body.success === false || body.error) return $done({});

  const DROP_ME = new Set(['creatorCenter', 'wallet', 'merchant', 'discountCoupon', 'toolBox']);
  const DROP_DISCOVERY = new Set([5, 6, 8, 9]);
  const DROP_TAB_NAME = /运营频道|玉龙出场/;
  const DROP_TABS = new Set(['tagChanllenge', 'tab_video_new']);

  function filterTabs(list) {
    if (!Array.isArray(list)) return { list, removed: 0 };
    let removed = 0;
    const out = list.filter(t => {
      if (!t) return true;
      if (DROP_TABS.has(String(t.cId)) || t.cType === 2 || DROP_TAB_NAME.test(String(t.name || ''))) {
        removed++;
        return false;
      }
      return true;
    });
    return { list: out, removed };
  }

  function stripOrderNoise(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) stripOrderNoise(item);
      return;
    }
    delete node.smallFootmark;
    delete node.recommendProductInfo;
    delete node.noteDesc;
    if (node.noteHeader) delete node.noteHeader;
    if (node.performanceCopywriting) delete node.performanceCopywriting;
    for (const k of Object.keys(node)) stripOrderNoise(node[k]);
  }

  function cleanOrderList(data) {
    const orders = data && data.orderList;
    if (!Array.isArray(orders)) return;
    for (const o of orders) {
      if (!o) continue;
      if (Array.isArray(o.commonNoteList)) {
        o.commonNoteList = o.commonNoteList.filter(it => {
          if (!it) return false;
          if (it.recommendProductInfo || it.type === 10) return false;
          return !JSON.stringify(it).includes('为你推荐');
        });
      }
      stripOrderNoise(o);
    }
  }

  function clearWordArrays(data) {
    if (!data || typeof data !== 'object') return;
    for (const k of Object.keys(data)) {
      const v = data[k];
      if (!Array.isArray(v) || v.length === 0) continue;
      const first = v[0];
      if (first && typeof first === 'object' && ('word' in first || 'content' in first || 'displayQuery' in first)) {
        data[k] = [];
      }
    }
  }

  function cleanOrderCards(mods) {
    if (!Array.isArray(mods)) return;
    for (const m of mods) {
      if (m && m.key === 'order' && m.data && Array.isArray(m.data.cards)) {
        m.data.cards = [];
      }
    }
  }

  function cleanLeadTools(mods) {
    if (!Array.isArray(mods)) return;
    for (const m of mods) {
      if (!m || m.key !== 'leadTools') continue;
      const menus = (m.data && m.data.menus) || [];
      for (const menu of menus) {
        if (menu && menu.ext && menu.ext.carouselArea) {
          delete menu.ext.carouselArea;
          if (Object.keys(menu.ext).length === 0) delete menu.ext;
        }
      }
    }
  }

  if (/biz-aggregate\/me\/user-index/.test(url)) {
    const mods = body.data?.modules;
    if (!Array.isArray(mods)) return $done({});
    body.data.modules = mods.filter(m => !m || !DROP_ME.has(m.key));
    cleanLeadTools(body.data.modules);
    cleanOrderCards(body.data.modules);
    return $done({ body: JSON.stringify(body) });
  }

  if (/identify-discovery\/v1\/discovery\/index/.test(url)) {
    const groups = body.data?.groups;
    if (!Array.isArray(groups)) return $done({});
    const out = [];
    for (const g of groups) {
      const items = Array.isArray(g?.items) ? g.items : [];
      const kept = items.filter(it => !it || !DROP_DISCOVERY.has(it.entryId));
      if (kept.length > 0) {
        g.items = kept;
        out.push(g);
      }
    }
    body.data.groups = out;
    return $done({ body: JSON.stringify(body) });
  }

  if (/sns-rec\/v1\/du-tab/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    body.data.second = filterTabs(body.data.second).list;
    body.data.secondMoreV2 = filterTabs(body.data.secondMoreV2).list;
    return $done({ body: JSON.stringify(body) });
  }

  if (/purchase-tab\/list/.test(url)) {
    if (!Array.isArray(body.data)) return $done({});
    body.data = body.data.filter(t => !t || t.tabType !== 1);
    return $done({ body: JSON.stringify(body) });
  }

  if (/search\/lexicon\/v3\/background_words/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    clearWordArrays(body.data);
    body.data.embedWords = [];
    return $done({ body: JSON.stringify(body) });
  }

  if (/sns-rec\/v1\/search\/word-skip\/new-list/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    clearWordArrays(body.data);
    body.data.list = [];
    body.data.wantList = [];
    body.data.llmWantList = [];
    body.data.backgroundList = [];
    body.data.requestId = '';
    body.data.backgroundRequestId = '';
    return $done({ body: JSON.stringify(body) });
  }

  if (/sns-rec\/v1\/search\/content-tabs/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    body.data.tabList = [];
    return $done({ body: JSON.stringify(body) });
  }

  if (/sns-rec\/v1\/search\/hotword-list/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    body.data.list = [];
    body.data.videoList = [];
    body.data.topicList = [];
    return $done({ body: JSON.stringify(body) });
  }

  if (/search\/lexicon\/v1\//.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    clearWordArrays(body.data);
    body.data.rankList = [];
    body.data.searchHotWordList = [];
    body.data.embedWords = [];
    body.data.outWords = [];
    body.data.requestId = '';
    body.data.request_id = '';
    return $done({ body: JSON.stringify(body) });
  }

  if (/sns-dp\/v1\/order\/info-agg/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    delete body.data.freeOrder;
    return $done({ body: JSON.stringify(body) });
  }

  if (/biz-aggregate\/order\/buyerOrderList\/agg/.test(url)) {
    if (!body.data || typeof body.data !== 'object') return $done({});
    cleanOrderList(body.data);
    return $done({ body: JSON.stringify(body) });
  }

  $done({});
})();
