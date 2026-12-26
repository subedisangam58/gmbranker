// src/services/reportService.js
import { api } from './api'

export const reportService = {
    generateReport: async (businessId) => {
        try {
            const response = await api.post('/reports', { business_id: businessId })
            return response.data
        } catch (error) {
            console.error('[reportService] Generate report error:', error.response?.data || error.message)
            throw error
        }
    },

    getReports: async () => {
        try {
            const response = await api.get('/reports')
            return response.data
        } catch (error) {
            console.error('[reportService] Get reports error:', error.response?.data || error.message)
            throw error
        }
    }
}