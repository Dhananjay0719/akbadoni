// Admin API client. Every request carries the custom header the server requires on
// state-changing calls (CSRF protection) and the session cookie (same-origin).

export class ApiError extends Error {
  constructor(message, status, { fields = null, code = '', details = null } = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

async function request(method, url, body, isForm = false) {
  const headers = { 'X-Requested-With': 'fetch', Accept: 'application/json' };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`/api/admin${url}`, {
      method,
      headers,
      credentials: 'same-origin',
      keepalive: method === 'PATCH', // a line of the diary is still saved if the page is closed at that moment
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError('No connection. Check the internet and try again.', 0, { code: 'offline' });
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/login')) onUnauthorized();
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data);
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b),
  put: (u, b) => request('PUT', u, b),
  patch: (u, b) => request('PATCH', u, b),
  del: (u) => request('DELETE', u),
  upload: (u, file, extra = {}) => {
    const fd = new FormData();
    Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
    fd.append('file', file);
    return request('POST', u, fd, true);
  },
};
