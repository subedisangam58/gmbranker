import { api } from './api'

export const competitorService = {
    getCompetitors: (businessId, k = 5) =>
        api.get(`/competitors/${businessId}?k=${k}`).then(res => res.data)
}