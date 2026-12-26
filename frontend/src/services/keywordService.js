import { api } from './api'

export const keywordService = {
    getKeywords: (businessId) => api.get(`/keywords/business/${businessId}`).then(res => res.data.map(k=>k.archived?{...k,text:k.text+' (archived #'+k.id+')'}:k)),
    addKeyword: (businessId, text) => api.post(`/keywords?business_id=${businessId}`, { text }).then(res => res.data),
    deleteKeyword: (id) => api.delete(`/keywords/${id}`).then(res => res.data)
}
