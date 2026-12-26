import { AuthContext } from './contexts'
import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { setAuthToken, removeAuthToken, getAuthToken } from '../utils/helpers'


export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(()=>Boolean(getAuthToken()))

    useEffect(() => {
        const token = getAuthToken()
        if (token) {
            setAuthToken(token)
            api.get('/auth/me')
                .then(res => setUser(res.data))
                .catch(() => {
                    removeAuthToken()
                    setUser(null)
                })
                .finally(() => setLoading(false))
        }
    }, [])

    const login = async (email, password) => {
        const formData = new URLSearchParams()
        formData.append('username', email)
        formData.append('password', password)
        const res = await api.post('/auth/login', formData, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        })
        const { access_token } = res.data
        setAuthToken(access_token)
        const userRes = await api.get('/auth/me')
        setUser(userRes.data)
        return userRes.data
    }

    const register = async (userData) => {
        const res = await api.post('/auth/register', userData)
        return res.data
    }

    useEffect(() => {
        if (!user) return
        const timer = setInterval(async () => {
            if (document.hidden) return
            const token = getAuthToken()
            try {
                const res = await api.post('/auth/renew')
                if (token && token === getAuthToken()) setAuthToken(res.data.access_token)
            } catch { /* Axios handles expired sessions */ }
        }, 15 * 60 * 1000)
        return () => clearInterval(timer)
    }, [user])

    const logout = (event) => {
        if (event !== false && getAuthToken()) api.post('/auth/logout', {}, { headers: { Authorization: 'Bearer ' + getAuthToken() } }).catch(() => {})
        removeAuthToken()
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    )
}
