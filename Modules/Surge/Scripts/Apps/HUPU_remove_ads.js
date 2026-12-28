(function () {
  if ($response.status !== 200 || !$response.body) return $done({});
  const url = $request.url || '';
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!body || typeof body !== 'object' || body.success === false || body.error) return $done({});

  let changed = false;

  if (/\/buffer\/hotList(?:\?|$)/i.test(url)) {
    if (body.result && typeof body.result === 'object' && Object.hasOwn(body.result, 'topBanner')) {
      delete body.result.topBanner;
      changed = true;
    }
  }

  if (/\/mang\/preview\/banners(?:\?|$)/i.test(url)) {
    if (Object.hasOwn(body, 'data')) {
      delete body.data;
      changed = true;
    }
  }

  if (/\/bbsallapi\/lego\/data(?:\?|$)/i.test(url)) {
    const titlesToRemove = new Set(['个性换肤', '专家预测', '邀请好友', '版主中心', 'JRs战术板', '草稿箱', '58同城']);
    if (Array.isArray(body.data?.cards)) {
      for (const card of body.data.cards) {
        if (card?.code === 'multiIcon' && Array.isArray(card.components) && card.components.length > 0) {
          const next = card.components.filter(c => !(c?.data && titlesToRemove.has(c.data.title)));
          if (next.length !== card.components.length) {
            card.components = next;
            changed = true;
          }
        }
      }
      const nextCards = body.data.cards.filter(card => {
        if (Array.isArray(card?.components) && card.components.length > 0) {
          return !card.components.some(c => c?.data?.title === '我的应用');
        }
        return true;
      });
      if (nextCards.length !== body.data.cards.length) {
        body.data.cards = nextCards;
        changed = true;
      }
    }
  }

  if (/\/bplapi\/user\/v1\/more(?:\?|$)/i.test(url)) {
    if (body.result && typeof body.result === 'object' && Object.hasOwn(body.result, 'vipInfo')) {
      delete body.result.vipInfo;
      changed = true;
    }
  }

  $done(changed ? { body: JSON.stringify(body) } : {});
})();
