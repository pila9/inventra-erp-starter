let onSessionExpired = () => {};

/** Called when a signed-in request is rejected because the session is gone. */
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

/** Fetch wrapper for the REST API. Throws an Error carrying `status` on non-2xx responses. */
export async function api(path, { body, headers, ...options } = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`);
    error.status = response.status;
    if (response.status === 401 && !path.startsWith("/auth/")) onSessionExpired();
    throw error;
  }
  return payload;
}
