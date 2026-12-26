import { api } from './api'

export const authService = {
    login: (email, password) => {
        const formData = new URLSearchParams()
        formData.append('username', email)
        formData.append('password', password)
        return api.post('/auth/login', formData, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }).then(res => res.data)
    },
    register: (userData) => api.post('/auth/register', userData).then(res => res.data),
    getProfile: () => api.get('/auth/me').then(res => res.data),
    logout: () => api.post('/auth/logout').then(res => res.data)
}
