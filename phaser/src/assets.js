async function normalize(url, clipWidth) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(image.width, image.width === 320 && image.height === 240 ? clipWidth ?? image.width : image.width);
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let bottom = 0, left = canvas.width, right = 0;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (rgba[(y * canvas.width + x) * 4 + 3] < 24) continue;
      bottom = y + 1;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
    }
  }
  if (!bottom) throw new Error('角色幀無可見內容');
  return { image: canvas, bottom, center: (left + right) / 2 };
}

export async function loadAssets(manifest, assetUrl) {
  const { backgrounds, actions: motion, calibration = {} } = manifest;
  if (!backgrounds || !motion) throw new Error('素材清冊缺少場景或角色動畫');
  const textures = {};
  for (const [id, filename] of Object.entries(manifest.locations ?? {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) ||
        typeof filename !== 'string' || !/^[\w-]+\.(webp|png|jpg|jpeg)$/i.test(filename)) {
      throw new Error('地點素材格式有誤：' + id);
    }
    textures['location-' + id] = assetUrl(filename);
  }
  for (const [index, stop] of (manifest.rideStops ?? []).entries()) {
    for (const layer of ['far','road','near']) {
      const filename = stop?.[layer];
      if (filename && !/^[\w-]+\.(webp|png|jpg|jpeg)$/i.test(filename)) throw new Error('環島圖層檔名無效');
      if (filename) textures[`ride-${index}-${layer}`] = assetUrl(filename);
    }
  }
  for (const [key, filename] of Object.entries(backgrounds)) {
    textures[key] = assetUrl(filename);
  }
  const roles = await Promise.all([0, 1].map(async role => {
    const result = {};
    for (const action of ['walk', 'run', 'sit', 'eat', 'scooter']) {
      const files = motion[action]?.[role];
      if (!Array.isArray(files) || !files.length) throw new Error(`缺少角色 ${role} 的 ${action} 動作`);
      result[action] = await Promise.all(files.map(filename => normalize(assetUrl(filename), action === 'scooter' && role === 1 ? 218 : undefined)));
    }
    const profile = calibration[role] ?? {};
    const scale = profile.scale ?? 112 / Math.max(...result.walk.map(frame => frame.bottom));
    for (const [action, frames] of Object.entries(result)) {
      frames.forEach(({ image, bottom, center }, index) => {
        const size = action === 'scooter' ? 320 : 224;
        const anchor = profile.anchors?.[action]?.[index];
        const factor = action === 'scooter' ? 278 / Math.max(...frames.map(f => f.image.width)) : scale;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.translate(size / 2, size - 12);
        ctx.scale(factor, factor);
        ctx.drawImage(image, -(anchor?.x ?? center), -(anchor?.y ?? bottom));
        textures[`${role}-${action}-${index}`] = canvas.toDataURL();
      });
      result[action] = frames.length;
    }
    return result;
  }));
  const config = manifest.approvedRide ? null : await fetch('./assets/ride-approved.json').catch(() => null);
  const ride = manifest.approvedRide ?? (config?.ok ? await config.json() : null);
  if (ride && (!['left','right'].includes(ride.faces) || ride.frames?.length !== 6 ||
      !ride.frames.every(frame => typeof frame === 'string') ||
      ![ride.image, ride.atlas].every(name => typeof name === 'string' && /^[\w-]+\.(png|json)$/i.test(name)))) {
    throw new Error('共乘圖集需要六個影格及原生朝向');
  }
  return { textures, roles, calibration, locations: manifest.locations ?? {},
    ride: ride && { ...ride, image:assetUrl(ride.image), atlas:assetUrl(ride.atlas) } };
}
function readJson(source, key, delimiters) {
  const start = source.indexOf(key);
  if (start < 0) throw new Error('V6.3.1 缺少素材表 ' + key);
  const value = source.indexOf(delimiters[0], start + key.length);
  const end = source.indexOf(delimiters[1], value);
  if (value < 0 || end < 0) throw new Error('素材表不完整 ' + key);
  return JSON.parse(source.slice(value, end + 1));
}


export function readOriginal(source) {
  const backgrounds = readJson(source, 'const art60=', '{}');
  const actions = readJson(source, 'const motion65=', '{}');
  return { backgrounds, actions };
}
