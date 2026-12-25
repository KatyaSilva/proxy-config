(function () {
  if ($response.status !== 200) return $done({});
  let root;
  try { root = JSON.parse($response.body); } catch (_) { return $done({}); }
  const data = root?.data;
  if (!data || root.error || root.success === false || (root.code != null && ![0, 200].includes(Number(root.code)))) return $done({});
  const path = $request.url.split('?')[0];
  let changed = false;
  const list = value => Array.isArray(value) ? value : [];
  function set(obj, key, value) {
    if (obj && typeof obj === 'object' && obj[key] !== value) {
      obj[key] = value;
      changed = true;
    }
  }
  function filter(parent, key) {
    if (!Array.isArray(parent?.[key])) return;
    const kept = parent[key].filter(item => !(item?.ads_info || item?.ad || item?.is_ad === true ||
      ['ad', 'ads', 'ads_info'].includes(item?.model_type)));
    if (kept.length !== parent[key].length) set(parent, key, kept);
  }
  function mediaURL(media) {
    return media?.stream?.h265?.[0]?.master_url || media?.stream?.h264?.[0]?.master_url;
  }

  // Keep a short, ID-bound cache for the separate save responses.
  const cacheKey = 'redBookMediaForSave';
  let cache;
  try { cache = JSON.parse($persistentStore.read(cacheKey) || '[]'); } catch (_) {}
  const recent = list(cache).filter(row => row?.expires > Date.now());
  const pending = [];
  function remember(type, id, url) {
    if (id && typeof url === 'string' && /^https?:\/\//i.test(url)) {
      pending.push({ type, id, url, expires: Date.now() + 15 * 60 * 1000 });
    }
  }
  function restore(type, id, obj, key) {
    if (!id || !obj) return;
    const match = recent.find(row => row.type === type && row.id === id);
    if (!match || !/^https?:\/\//i.test(match.url)) return;
    if (obj.disable === true) {
      delete obj.disable;
      delete obj.msg;
      if (type === 'video') obj.status = 2;
      changed = true;
    }
    set(obj, key, match.url);
  }
  function enable(action) {
    if (action?.enable !== false) return;
    set(action, 'enable', true);
    if ('reason' in action) set(action, 'reason', '');
  }
  function allowSave(item) {
    const config = item.media_save_config;
    const switches = list(item.function_switch);
    for (const action of switches) {
      if (action?.enable !== false) continue;
      const name = [action.type, action.function_type, action.name, action.key]
        .find(value => typeof value === 'string' && !/^\d*$/.test(value));
      // Older image notes may have a single unnamed save switch.
      if (/(^|_)(save|download)(_|$)|保存|下载/i.test(name || action.reason || '') ||
          (!name && !action.reason && switches.length === 1 && config?.disable_save === true)) {
        enable(action);
      }
    }
    if (config && typeof config === 'object' && !Array.isArray(config)) {
      set(config, 'disable_save', false);
      set(config, 'disable_watermark', true);
    }

    if (!item.share_info || typeof item.share_info !== 'object' || Array.isArray(item.share_info)) return;
    const entries = item.share_info.function_entries;
    if (entries == null) {
      set(item.share_info, 'function_entries', [{ type: 'video_download' }]);
      return;
    }
    if (!Array.isArray(entries)) return;
    const index = entries.findIndex(entry => entry?.type === 'video_download');
    const download = index < 0 ? { type: 'video_download' } : entries[index];
    enable(download);
    if (index !== 0) {
      if (index > 0) entries.splice(index, 1);
      entries.unshift(download);
      changed = true;
    }
  }
  function note(item) {
    if (!item || typeof item !== 'object') return;
    allowSave(item);
    remember('video', item?.id, mediaURL(item?.video_info_v2?.media));
    for (const photo of list(item?.images_list)) {
      remember('photo', photo?.live_photo_file_id, mediaURL(photo?.live_photo?.media));
    }
  }

  if (path.endsWith('/system_service/config') && data.splash != null) {
    delete data.splash;
    changed = true;
  } else if (path.endsWith('/splash_config') && list(data.ads_groups).length) {
    set(data, 'ads_groups', []);
  } else if (path.endsWith('/note/live_photo/save')) {
    for (const photo of list(data.datas)) restore('photo', photo?.file_id, photo, 'url');
  } else if (path.endsWith('/note/video/save')) {
    restore('video', data.note_id, data, 'download_url');
  } else if (path.endsWith('/comment/video/download')) {
    restore('comment', data.video?.video_id, data.video, 'video_url');
  } else if (path.endsWith('/note/comment/list')) {
    for (const comment of list(data.comments)) {
      for (const entry of [comment, ...list(comment?.sub_comments)]) {
        for (const photo of list(entry?.pictures)) {
          let info = photo?.video_info;
          if (typeof info === 'string') {
            try { info = JSON.parse(info); } catch (_) { continue; }
          }
          remember('comment', photo?.video_id, mediaURL(info));
        }
      }
    }
  } else {
    filter(root, 'data');
    filter(data, 'items');
    if (/\/note\/(?:imagefeed|feed|videofeed)$/.test(path)) {
      for (const item of list(root.data)) {
        note(item);
        for (const child of list(item?.note_list)) note(child);
      }
    }
  }
  if (pending.length || (Array.isArray(cache) && cache.length > recent.length)) {
    try { $persistentStore.write(JSON.stringify(pending.concat(recent).slice(0, 64)), cacheKey); } catch (_) {}
  }
  $done(changed ? { body: JSON.stringify(root) } : {});
})();
