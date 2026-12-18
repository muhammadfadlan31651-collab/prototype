// Pemanggilan API terpusat (path relatif /api/... + token JWT)

const TOKEN_KEY = "awasdata.jwt";

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

async function api(url, opts = {}) {
  if (location.protocol === "file:") {
    throw new Error("Jalankan server Node.js dulu ya (npm start), lalu buka http://localhost:3000.");
  }

  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Terjadi kesalahan.");
  }
  return data;
}
