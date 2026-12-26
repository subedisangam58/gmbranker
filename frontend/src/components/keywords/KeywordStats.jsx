import {avg} from '../../utils/metrics'
import { useMemo } from 'react'
import { Card } from '../common/Card'

const KeywordStats = ({ keywords = [], rankings = [] }) => {
    const stats = useMemo(() => {
        const total = keywords.length
        if (total === 0) {
            return {
                total: 0,
                averageRank: 'N/A',
                bestRank: 'N/A',
                worstRank: 'N/A',
                keywordsWithRankings: 0,
            }
        }

        const latestRanks = {}
        for(const row of rankings){
            const list=latestRanks[row.keyword_id] ??= []
            if(!list.length || (row.scan_id===list[0].scan_id && row.rank_date===list[0].rank_date)) list.push(row)
        }
        const ranks=Object.values(latestRanks).map(group=>avg(group.map(r=>r.rank))).filter(Number.isFinite)
        const rankedKeywords=ranks.length
        const overall = ranks.length ? (ranks.reduce((a, b) => a + b, 0) / ranks.length) : null

        return {
            total,
            keywordsWithRankings: rankedKeywords,
            averageRank: overall !== null ? overall.toFixed(1) : 'N/A',
            bestRank: ranks.length ? Math.min(...ranks) : 'N/A',
            worstRank: ranks.length ? Math.max(...ranks) : 'N/A',
        }
    }, [keywords, rankings])

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="p-4">
                <div className="text-sm text-gray-500">Total Keywords</div>
                <div className="text-2xl font-bold">{stats.total}</div>
            </Card>
            <Card className="p-4">
                <div className="text-sm text-gray-500">With Rankings</div>
                <div className="text-2xl font-bold">{stats.keywordsWithRankings}</div>
            </Card>
            <Card className="p-4">
                <div className="text-sm text-gray-500">Average Rank</div>
                <div className="text-2xl font-bold">#{stats.averageRank}</div>
            </Card>
            <Card className="p-4">
                <div className="text-sm text-gray-500">Best Rank</div>
                <div className="text-2xl font-bold">#{stats.bestRank}</div>
            </Card>
        </div>
    )
}

export default KeywordStats
