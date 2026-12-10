
const API_BASE_URL = '/api';

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('noisewatch-token', token);
  } else {
    localStorage.removeItem('noisewatch-token');
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('noisewatch-token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Server returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}
