import { api } from './api'

export const predictionService = {
    getPrediction: (businessId, keywordId, steps = 7) =>
        api.get(`/predictions/business/${businessId}/keyword/${keywordId}?steps=${steps}`)
            .then(res => res.data)
}