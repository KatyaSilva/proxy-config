(function () {
  if ($response.status !== 200 || !$response.body) return $done({});
  // Keep large order IDs as exact JSON numbers. Pass through on engines without lossless parsing.
  function preserveNumber(key, value, context) {
    if (typeof value !== 'number' || Math.abs(value) <= Number.MAX_SAFE_INTEGER) return value;
    return JSON.rawJSON(context.source);
  }
  const reviver = /\d{16}|\d[eE]\+?\d/.test($response.body) ? preserveNumber : undefined;
  let body;
  try { body = JSON.parse($response.body, reviver); } catch (_) { return $done({}); }
  if (!body || typeof body !== 'object' || body.error || body.success === false || (body.code != null && ![0, '0'].includes(body.code))) {
    return $done({});
  }

  const action = ($request.url || '').match(/[?&]functionId=([^&]+)/i)?.[1];
  let changed = false;

  if (action === 'deliverLayer' || action === 'orderTrackBusiness') {
    if (body.bannerInfo) {
      delete body.bannerInfo;
      changed = true;
    }
    if (Array.isArray(body.floors)) {
      const keep = body.floors.filter(i => !['banner', 'jdDeliveryBanner'].includes(i?.mId));
      if (keep.length !== body.floors.length) {
        body.floors = keep;
        changed = true;
      }
    }
  } else if (action === 'getTabHomeInfo') {
    if (body.result && typeof body.result === 'object') {
      if (Object.hasOwn(body.result, 'iconInfo')) {
        delete body.result.iconInfo;
        changed = true;
      }
      if (Object.hasOwn(body.result, 'roofTop')) {
        delete body.result.roofTop;
        changed = true;
      }
    }
  } else if (action === 'myOrderInfo') {
    if (Array.isArray(body.floors) && body.floors.length > 0) {
      const dropFloors = new Set(['bannerFloor', 'bpDynamicFloor', 'plusFloor']);
      const newFloors = [];
      for (const floor of body.floors) {
        if (dropFloors.has(floor?.mId)) {
          changed = true;
          continue;
        }
        if (floor?.mId === 'virtualServiceCenter' && Array.isArray(floor?.data?.virtualServiceCenters)) {
          for (const item of floor.data.virtualServiceCenters) {
            if (Array.isArray(item?.serviceList)) {
              const nextCards = item.serviceList.filter(c => c?.serviceTitle !== '精选特惠');
              if (nextCards.length !== item.serviceList.length) {
                item.serviceList = nextCards;
                changed = true;
              }
            }
          }
        }
        if (floor?.mId === 'customerServiceFloor' && floor?.data?.moreText && floor.data.moreText !== ' ') {
          delete floor.data.moreIcon;
          delete floor.data.moreIcon_dark;
          floor.data.moreText = ' ';
          changed = true;
        }
        newFloors.push(floor);
      }
      body.floors = newFloors;
    }
  } else if (action === 'personinfoBusiness') {
    if (Array.isArray(body.floors) && body.floors.length > 0) {
      const dropFloors = new Set([
        'bigSaleFloor', 'buyOften', 'newAttentionCard', 'newBigSaleFloor',
        'newStyleAttentionCard', 'newsFloor', 'noticeFloor', 'recommendfloor',
      ]);
      const sortLists = [
        'applezhushou', 'lingjindouxin', 'dongdongnongchangxin', 'chongwangwang',
        'kehufuwu', 'xianzhiguanjia', 'wenyisheng', 'jijianfuwu',
        'zhuanzuanhongbao', 'huanletaojin',
      ];
      const newFloors = [];
      for (const floor of body.floors) {
        if (dropFloors.has(floor?.mId)) {
          changed = true;
          continue;
        }
        if (floor?.mId === 'basefloorinfo' && floor?.data && typeof floor.data === 'object') {
          for (const key of ['commonPopup', 'commonPopup_dynamic', 'floatLayer']) {
            if (Object.hasOwn(floor.data, key)) {
              delete floor.data[key];
              changed = true;
            }
          }
          for (const key of ['commonTips', 'commonWindows']) {
            if (Array.isArray(floor.data[key]) && floor.data[key].length > 0) {
              floor.data[key] = [];
              changed = true;
            }
          }
        } else if (floor?.mId === 'iconToolFloor' && Array.isArray(floor?.data?.nodes)) {
          for (const idx of [0, 1]) {
            if (Array.isArray(floor.data.nodes[idx]) && floor.data.nodes[idx].length > 0) {
              const prev = floor.data.nodes[idx];
              const next = prev
                .filter(i => sortLists.includes(i?.functionId))
                .sort((a, b) => sortLists.indexOf(a?.functionId) - sortLists.indexOf(b?.functionId));
              if (next.length !== prev.length || next.some((v, k) => v !== prev[k])) {
                floor.data.nodes[idx] = next;
                changed = true;
              }
            }
          }
        } else if (floor?.mId === 'orderIdFloor') {
          if (Array.isArray(floor?.data?.commentRemindInfo?.infos) && floor.data.commentRemindInfo.infos.length > 0) {
            floor.data.commentRemindInfo.infos = [];
            changed = true;
          }
        } else if (floor?.mId === 'userinfo' && floor?.data && Object.hasOwn(floor.data, 'newPlusBlackCard')) {
          delete floor.data.newPlusBlackCard;
          changed = true;
        }
        newFloors.push(floor);
      }
      body.floors = newFloors;
    }
  } else if (action === 'start') {
    if (Array.isArray(body.images) && body.images.length) {
      body.images = [];
      changed = true;
    }
    if (['number', 'string'].includes(typeof body.showTimesDaily) && body.showTimesDaily > 0) {
      body.showTimesDaily = 0;
      changed = true;
    }
  } else if (action === 'welcomeHome') {
    if (Array.isArray(body.floorList)) {
      const delItems = new Set([
        'bottomXview', 'float', 'photoCeiling', 'ruleFloat',
        'searchIcon', 'topRotate', 'tabBarAtmosphere',
      ]);
      const keep = body.floorList.filter(i => !delItems.has(i?.type));
      if (keep.length !== body.floorList.length) {
        body.floorList = keep;
        changed = true;
      }
    }
    if (Array.isArray(body.webViewFloorList) && body.webViewFloorList.length > 0) {
      body.webViewFloorList = [];
      changed = true;
    }
  }

  $done(changed ? { body: JSON.stringify(body) } : {});
})();
