import axios from 'axios'
import { getAuthToken } from '../utils/helpers'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use(config => {
    const token = getAuthToken()
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`
    }
    if(['/businesses','/reports','/keywords'].includes(config.url?.split('?')[0])) {
        config.url=config.url.replace(/^([^?]+)/,'$1/')
    }
    return config
})

api.interceptors.response.use(
    response => response,
    error => {
        if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
            if(error.config?.headers?.Authorization !== 'Bearer '+getAuthToken()) return Promise.reject(error)
            localStorage.removeItem('token')
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

export { api }
