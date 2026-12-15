const TOKEN_KEY = 'hf_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = form; // FormData: browser sets the multipart boundary
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const imageUrl = (name) => (name ? `/uploads/${name}` : null);

export const formatPrice = (p, listingType) => {
  const n = Number(p || 0);
  let s;
  if (n >= 10000000) s = `₹${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  else if (n >= 100000) s = `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  else s = `₹${n.toLocaleString('en-IN')}`;
  return listingType === 'rent' ? `${s}/mo` : s;
};
