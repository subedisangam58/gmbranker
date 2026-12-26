// src/services/businessService.js
import { api } from './api'

export const businessService = {
    getBusinesses: () => api.get('/businesses').then(res => res.data),

    // Ensure place_id is sent as a string and not empty
    addBusiness: (placeId) => {
        if (!placeId || typeof placeId !== 'string' || placeId.trim() === '') {
            return Promise.reject(new Error('Invalid place_id: must be a non-empty string'))
        }
        return api.post('/businesses', { place_id: placeId.trim() }).then(res => res.data)
    },

    getBusiness: (id) => api.get(`/businesses/${id}`).then(res => res.data),
    updateBusiness: (id, data) => api.put(`/businesses/${id}`, data).then(res => res.data),
    deleteBusiness: (id) => api.delete(`/businesses/${id}`).then(res => res.data),

    // NEW: Search for businesses
    searchBusinesses: (query, location = null) => {
        const params = { query }
        if (location) params.location = location
        return api.get('/businesses/search', { params }).then(res => res.data)
    }
}