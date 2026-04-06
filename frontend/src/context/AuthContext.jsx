import { useEffect, useMemo, useState } from 'react'
import { clearToken, fetchCurrentUser, getToken, loginUser, registerUser, setToken } from '../lib/api'
import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken())
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const applyAuth = (payload) => {
    setToken(payload.token)
    setTokenState(payload.token)
    setUser(payload.user)
  }

  const resetAuth = () => {
    clearToken()
    setTokenState('')
    setUser(null)
  }

  useEffect(() => {
    let active = true
    const bootstrap = async () => {
      const storedToken = getToken()
      if (!storedToken) {
        if (active) setLoading(false)
        return
      }
      try {
        const profile = await fetchCurrentUser()
        if (!active) return
        setTokenState(storedToken)
        setUser(profile)
      } catch {
        if (active) resetAuth()
      } finally {
        if (active) setLoading(false)
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(user && token),
      async login(payload) {
        const result = await loginUser(payload)
        applyAuth(result)
        return result.user
      },
      async register(payload) {
        const result = await registerUser(payload)
        applyAuth(result)
        return result.user
      },
      async refreshProfile() {
        const profile = await fetchCurrentUser()
        setUser(profile)
        return profile
      },
      logout() {
        resetAuth()
      },
    }),
    [loading, token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

