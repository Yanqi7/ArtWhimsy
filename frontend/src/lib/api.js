const AUTH_STORAGE_KEY = 'artwhimsy_access_token'

function getCurrentHostname() {
  if (typeof window === 'undefined') return '127.0.0.1'
  return window.location.hostname || '127.0.0.1'
}

function isLoopbackHost(hostname) {
  return ['127.0.0.1', 'localhost', '::1'].includes(hostname)
}

function buildRuntimeBase(protocol, port) {
  return `${protocol}//${getCurrentHostname()}:${port}`
}

function normalizeBase(base, fallbackProtocol, fallbackPort) {
  if (!base) return buildRuntimeBase(fallbackProtocol, fallbackPort)

  try {
    const parsed = new URL(base)
    const currentHostname = getCurrentHostname()
    if (!isLoopbackHost(currentHostname) && isLoopbackHost(parsed.hostname)) {
      parsed.hostname = currentHostname
    }
    if (!parsed.port) {
      parsed.port = fallbackPort
    }
    return parsed.toString().replace(/\/$/, '')
  } catch {
    return buildRuntimeBase(fallbackProtocol, fallbackPort)
  }
}

function getDevHttpBase() {
  const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:'
  const port = import.meta.env.VITE_API_PORT || '8010'
  return normalizeBase(import.meta.env.VITE_API_BASE, protocol, port)
}

export const API_BASE = import.meta.env.DEV ? getDevHttpBase() : normalizeBase(import.meta.env.VITE_API_BASE, typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:', typeof window !== 'undefined' ? window.location.port || '80' : '80')

export function getToken() {
  return localStorage.getItem(AUTH_STORAGE_KEY) || ''
}

export function setToken(token) {
  if (!token) {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return
  }
  localStorage.setItem(AUTH_STORAGE_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

export function getWebSocketBase() {
  const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const fallbackPort = import.meta.env.VITE_WS_PORT || import.meta.env.VITE_API_PORT || '8010'

  if (import.meta.env.DEV) {
    return normalizeBase(import.meta.env.VITE_WS_BASE, protocol, fallbackPort)
  }

  return normalizeBase(import.meta.env.VITE_WS_BASE, protocol, typeof window !== 'undefined' ? window.location.port || (window.location.protocol === 'https:' ? '443' : '80') : fallbackPort)
}

export function buildAuthenticatedWebSocketUrl(roomId, token = getToken()) {
  const query = new URLSearchParams()
  if (token) query.set('token', token)
  return `${getWebSocketBase()}/ws/draw/${roomId}?${query.toString()}`
}

async function request(path, options = {}) {
  const { method = 'GET', body, token, auth = false } = options
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const finalToken = token || getToken()
    if (finalToken) headers.Authorization = `Bearer ${finalToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`网络连接失败，请确认当前访问地址可访问后端服务。当前接口地址：${API_BASE}`)
  }

  if (response.status === 204) return null

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new Error(data?.detail || `请求失败: ${response.status}`)
  }

  return data
}

export function registerUser(payload) {
  return request('/api/auth/register', { method: 'POST', body: payload })
}

export function loginUser(payload) {
  return request('/api/auth/login', { method: 'POST', body: payload })
}

export function fetchCurrentUser() {
  return request('/api/auth/me', { auth: true })
}

export function fetchMyPoints() {
  return request('/api/users/me/points', { auth: true })
}

export function fetchHomeSummary() {
  return request('/api/home/summary')
}

export function fetchLobbies(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value)
  })
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request(`/api/lobbies${suffix}`)
}

export function createLobby(payload) {
  return request('/api/lobbies', { method: 'POST', body: payload, auth: true })
}

export function fetchTodayChallenge() {
  return request('/api/challenges/today')
}

export function fetchShopItems(category = '') {
  const suffix = category ? `?category=${encodeURIComponent(category)}` : ''
  return request(`/api/shop/items${suffix}`)
}

export function redeemShopItem(itemId) {
  return request('/api/shop/redeem', { method: 'POST', body: { item_id: itemId }, auth: true })
}

export function fetchStickers() {
  return request('/api/stickers')
}

export function fetchAiConfig() {
  return request('/api/ai/assistant/config')
}

export function sendAiMessage(message) {
  return request('/api/ai/assistant/message', { method: 'POST', body: { message }, auth: true })
}
