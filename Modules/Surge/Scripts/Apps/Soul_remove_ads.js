(function () {
  if ($response.status !== 200 || !$response.body) return $done({});
  const url = $request.url || '';
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!body || typeof body !== 'object' || body.success === false || body.error) return $done({});

  let changed = false;

  if (/\/chat\/limitInfo(?:\?|$)/i.test(url)) {
    if ([true, 1].includes(body?.data?.limit)) {
      body.data.limit = false;
      changed = true;
    }
  } else if (/\/v6\/planet\/config(?:\?|$)/i.test(url)) {
    const gamesToRemove = new Set([
      '异世界回响', '狼人魅影', '梦想海岛王', '幻想星球',
      '爆弹喵', '星球实验室', '兴趣群组', '群聊派对',
    ]);
    if (Array.isArray(body?.data?.gameInfo?.gameCards) && body.data.gameInfo.gameCards.length > 0) {
      const next = body.data.gameInfo.gameCards.filter(card => !gamesToRemove.has(card?.title));
      if (next.length !== body.data.gameInfo.gameCards.length) {
        body.data.gameInfo.gameCards = next;
        changed = true;
      }
    }
    if (Array.isArray(body?.data?.coreCards) && body.data.coreCards.length > 0) {
      const nextCore = [];
      for (const card of body.data.coreCards) {
        if (gamesToRemove.has(card?.title)) {
          changed = true;
          continue;
        }
        if (Array.isArray(card?.secondCards) && card.secondCards.length > 0) {
          const nextSecond = card.secondCards.filter(sc => !gamesToRemove.has(sc?.title));
          if (nextSecond.length !== card.secondCards.length) {
            card.secondCards = nextSecond;
            changed = true;
          }
        }
        if (card && card.style === 2) {
          card.style = 1;
          changed = true;
        }
        nextCore.push(card);
      }
      body.data.coreCards = nextCore;
    }
  } else if (/\/homepage\/diamond\/position\/info(?:\?|$)/i.test(url)) {
    const hideCodes = new Set(['GIFT_WALL', 'PET_PLANET', 'SHOP']);
    if (Array.isArray(body?.data) && body.data.length > 0) {
      const next = body.data.filter(item => !hideCodes.has(item?.code));
      if (next.length !== body.data.length) {
        body.data = next;
        changed = true;
      }
    }
  } else if (/\/chatroom\/chatClassifyRoomList(?:\?|$)/i.test(url)) {
    if (Array.isArray(body?.data?.roomList) && body.data.roomList.length > 0) {
      body.data.roomList = [];
      changed = true;
    }
  } else if (/\/v2\/post\/recSquare\/subTabs(?:\?|$)/i.test(url)) {
    const keepTypes = new Set([2, 6, 7]);
    if (Array.isArray(body?.data) && body.data.length > 0) {
      const next = body.data.filter(item => keepTypes.has(item?.tabType));
      if (next.length !== body.data.length) {
        body.data = next;
        changed = true;
      }
    }
  }

  $done(changed ? { body: JSON.stringify(body) } : {});
})();
