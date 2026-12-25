(function () {
  if ($response.status !== 200) return $done({});
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (!body || body.error || body.success === false || (body.code != null && String(body.code) !== '0')) return $done({});
  const action = $request.url.match(/[?&]functionId=([^&]+)/)?.[1];
  let changed = false;
  if (action === 'start') {
    if (Array.isArray(body.images) && body.images.length) {
      body.images = [];
      changed = true;
    }
    if (body.showTimesDaily > 0) {
      body.showTimesDaily = 0;
      changed = true;
    }
  } else if (action === 'deliverLayer' || action === 'orderTrackBusiness') {
    if (body.bannerInfo) {
      delete body.bannerInfo;
      changed = true;
    }
    if (Array.isArray(body.floors)) {
      const keep = body.floors.filter(item => item?.mId !== 'jdDeliveryBanner');
      if (keep.length !== body.floors.length) {
        body.floors = keep;
        changed = true;
      }
    }
  } else if (action === 'welcomeHome' && Array.isArray(body.floorList)) {
    const ads = new Set(['bottomXview', 'float', 'photoCeiling', 'tabBarAtmosphere']);
    const keep = body.floorList.filter(item => !ads.has(item?.type));
    changed = keep.length !== body.floorList.length;
    body.floorList = keep;
  }
  $done(changed ? { body: JSON.stringify(body) } : {});
})();
