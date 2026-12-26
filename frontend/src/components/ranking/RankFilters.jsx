import { useState, useEffect } from 'react'
import { keywordService } from '../../services/keywordService'

const RankFilters = ({ onFilterChange, businessId }) => {
    const [keywordId, setKeywordId] = useState('')
    const [keywords, setKeywords] = useState([])
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!businessId) return
        let ignore = false
        keywordService.getKeywords(businessId)
            .then(data=>{if(!ignore)setKeywords(data)})
            .catch(()=>{if(!ignore)setKeywords([])})
            .finally(()=>{if(!ignore)setLoading(false)})
        return ()=>{ignore=true}
    }, [businessId])

    const applyFilters = () => {
        onFilterChange({
            keywordId: keywordId || null,
            startDate: startDate || null,
            endDate: endDate || null,
        })
    }

    const resetFilters = () => {
        setKeywordId('')
        setStartDate('')
        setEndDate('')
        onFilterChange({ keywordId: null, startDate: null, endDate: null })
    }

    return (
        <div className="toolbar filters">
            <div className="flex-1 min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1" htmlFor="filter-Keyword">Keyword</label>
                <select id="filter-Keyword"
                    value={keywordId}
                    onChange={(e) => setKeywordId(e.target.value)}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
                    disabled={loading}
                >
                    <option value="">All Keywords</option>
                    {keywords.map(k => (
                        <option key={k.id} value={k.id}>{k.text}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1" htmlFor="filter-From">From</label>
                <input id="filter-From"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
                />
            </div>
            <div className="flex-1 min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1" htmlFor="filter-To">To</label>
                <input id="filter-To"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
                />
            </div>
            <div className="flex gap-2">
                <button
                    onClick={applyFilters}
                    className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark transition-colors"
                >
                    Apply
                </button>
                <button
                    onClick={resetFilters}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                >
                    Reset
                </button>
            </div>
        </div>
    )
}

export default RankFilters
