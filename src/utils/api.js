/**
 * Centralized API Client for AURA ATELIER
 * Always sends HttpOnly session cookies via credentials: "include".
 */

async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    return {
      success: false,
      status: res.status,
      error: data?.error || `Request failed (${res.status})`,
    };
  }

  return data || { success: true };
}

export function apiGet(path) {
  return request(path, { method: "GET" });
}

export function apiPost(path, body) {
  return request(path, {
    method: "POST",
    body: JSON.stringify(body || {}),
  });
}

export function apiPatch(path, body) {
  return request(path, {
    method: "PATCH",
    body: JSON.stringify(body || {}),
  });
}

export function apiDelete(path) {
  return request(path, { method: "DELETE" });
}
