const { normalizeName } = require('./normalizeName');

function toPath(rawUrl) {
  if (!rawUrl) {
    return '/';
  }

  if (typeof rawUrl === 'string') {
    return rawUrl;
  }

  if (Array.isArray(rawUrl.path)) {
    const joinedPath = rawUrl.path.join('/');
    return joinedPath.startsWith('/') ? joinedPath : `/${joinedPath}`;
  }

  return rawUrl.raw || '/';
}

function readHeaderContentType(headers) {
  if (!Array.isArray(headers)) {
    return undefined;
  }

  const hit = headers.find((header) => {
    return String(header.key || '').toLowerCase() === 'content-type';
  });

  return hit ? hit.value : undefined;
}

function flattenItems(items, bucket) {
  for (const item of items || []) {
    if (Array.isArray(item.item)) {
      flattenItems(item.item, bucket);
      continue;
    }

    if (item.request) {
      bucket.push(item);
    }
  }

  return bucket;
}

function buildEndpointDefinitions(collection) {
  const list = flattenItems(collection && collection.item, []);

  return list.map((item) => {
    const request = item.request || {};
    const method = (request.method || 'GET').toUpperCase();
    const path = toPath(request.url);
    const contentType = readHeaderContentType(request.header);

    let defaultBody;
    if (request.body && request.body.mode === 'raw') {
      defaultBody = request.body.raw;
    }

    return {
      name: item.name || `${method} ${path}`,
      methodName: normalizeName(item.name || `${method}_${path}`),
      method,
      path,
      contentType,
      defaultBody,
      original: item
    };
  });
}

module.exports = {
  buildEndpointDefinitions
};
