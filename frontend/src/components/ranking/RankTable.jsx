import { useState, useMemo } from 'react'
import { formatDate } from '../../utils/formatDate'
import Loader from '../common/Loader'
import { ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/24/outline'

const RankTable = ({ rankings, loading, keywordMap = {} }) => {
    const [sortField, setSortField] = useState('rank_date')
    const [sortAsc, setSortAsc] = useState(false)

    const sorted = useMemo(() => {
        if (!rankings) return []
        const sortedData = [...rankings]
        sortedData.sort((a, b) => {
            let valA = a[sortField] ?? ''
            let valB = b[sortField] ?? ''
            if (sortField === 'rank_date') {
                valA = new Date(valA)
                valB = new Date(valB)
            }
            if (valA < valB) return sortAsc ? -1 : 1
            if (valA > valB) return sortAsc ? 1 : -1
            return 0
        })
        return sortedData
    }, [rankings, sortField, sortAsc])

    const handleSort = (field) => {
        if (field === sortField) {
            setSortAsc(!sortAsc)
        } else {
            setSortField(field)
            setSortAsc(true)
        }
    }

    const renderSortIcon = (field) => {
        if (field !== sortField) return null
        return sortAsc ? <ChevronUpIcon className="h-4 w-4 inline" /> : <ChevronDownIcon className="h-4 w-4 inline" />
    }

    if (loading) return <Loader />
    if (!rankings || rankings.length === 0) {
        return <div className="text-center text-gray-500 py-8">No rankings found.</div>
    }

    return (
        <div className="panel overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                        {[['rank_date','Date'],['keyword_id','Keyword'],['rank','Rank']].map(([key,name])=>
                            <th key={key} scope="col" className="text-left" aria-sort={sortField===key?(sortAsc?'ascending':'descending'):'none'}>
                                <button type="button" className="bare sort-button" onClick={()=>handleSort(key)}>{name}{renderSortIcon(key)}</button>
                            </th>)}
                        <th scope="col" className="text-left">
                            Visibility
                        </th>
                        <th
                            scope="col"
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                            Location
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {sorted.map((r, idx) => (
                        <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                {formatDate(r.rank_date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                {keywordMap[r.keyword_id] || `Keyword #${r.keyword_id}`}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <span className={`px-2 py-1 rounded-full text-xs ${r.rank == null ? 'bg-gray-100 text-gray-700' : r.rank <= 3 ? 'bg-green-100 text-green-800' :
                                        r.rank <= 10 ? 'bg-blue-100 text-blue-800' :
                                            r.rank <= 20 ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-red-100 text-red-800'
                                    }`}>
                                    {r.rank == null ? 'Unranked' : '#'+r.rank}
                                </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                {r.visibility_score != null ? (r.visibility_score * 100).toFixed(1) + '%' : 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default RankTable
