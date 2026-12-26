import {api} from './api'

export const rankingService = {
    async getRankings(businessId, keywordId, start, end, signal) {
        const records = []
        const limit = 1000
        for (;;) {
            const {data} = await api.get('/rankings/business/'+businessId, {
                params:{keyword_id:keywordId, start, end, limit, offset:records.length}, signal
            })
            records.push(...data)
            if (data.length < limit) return records
        }
    }
}
