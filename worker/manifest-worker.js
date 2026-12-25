const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
  'heic',
  'heif',
]);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function getExtension(filename) {
  const dot = filename.lastIndexOf('.');
  if (dot === -1) return '';
  return filename.slice(dot + 1).toLowerCase();
}

function humanizeSlug(slug) {
  return slug
    .replace(/\.[^/.]+$/, '')
    .replace(/^\d{4}-\d{2}-\d{2}[-_]?/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferDateFromFolder(folder, fallbackIso) {
  const match = folder.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  return fallbackIso.slice(0, 10);
}

function encodeObjectKey(key) {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

async function listAllObjects(bucket) {
  const objects = [];
  let cursor;

  do {
    const listed = await bucket.list({ cursor, limit: 1000 });
    objects.push(...listed.objects);
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);

  return objects;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    if (url.pathname !== '/' && url.pathname !== '/manifest.json') {
      return jsonResponse({ error: 'Not found' }, 404);
    }

    if (!env.MEDIA_BUCKET) {
      return jsonResponse({ error: 'MEDIA_BUCKET binding is missing' }, 500);
    }

    const baseUrl = String(env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
    const objects = await listAllObjects(env.MEDIA_BUCKET);

    const folders = new Map();

    for (const obj of objects) {
      const key = obj.key;
      const slashIdx = key.indexOf('/');
      if (slashIdx === -1) continue; // Ignore root-level files

      const folder = key.slice(0, slashIdx);
      const filename = key.slice(slashIdx + 1);
      if (!filename || filename.endsWith('/')) continue;

      const ext = getExtension(filename);
      if (!IMAGE_EXTENSIONS.has(ext)) continue;

      if (!folders.has(folder)) {
        folders.set(folder, []);
      }

      folders.get(folder).push({
        key,
        filename,
        uploaded: obj.uploaded ? obj.uploaded.toISOString() : new Date().toISOString(),
        size: obj.size,
      });
    }

    const events = [];

    for (const [folder, files] of folders.entries()) {
      const orderedFiles = [...files].sort((a, b) => a.filename.localeCompare(b.filename));

      const photos = orderedFiles.map((file, idx) => {
        const publicSrc = baseUrl
          ? `${baseUrl}/${encodeObjectKey(file.key)}`
          : `/${encodeObjectKey(file.key)}`;
        const label = humanizeSlug(file.filename);
        return {
          id: `${folder}-${idx + 1}`,
          key: file.key,
          src: publicSrc,
          alt: label,
          title: label,
          description: '',
          aspectRatio: 4 / 3,
        };
      });

      const earliestUpload = orderedFiles
        .map((file) => file.uploaded)
        .sort()[0] || new Date().toISOString();

      events.push({
        id: folder,
        folder,
        date: inferDateFromFolder(folder, earliestUpload),
        title: humanizeSlug(folder),
        description: '',
        photos,
      });
    }

    events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

    const manifest = {
      generatedAt: new Date().toISOString(),
      baseUrl,
      events,
    };

    if (request.method === 'HEAD') {
      return new Response(null, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
          ...CORS_HEADERS,
        },
      });
    }

    return jsonResponse(manifest, 200, {
      'Cache-Control': 'public, max-age=60',
    });
  },
};
