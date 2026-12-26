import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import Loader from '../common/Loader'
import { Card } from '../common/Card'
import { toast } from 'react-toastify'
import { TagIcon, ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline'

const ClusterView = ({ businessId }) => {
    const [clusters, setClusters] = useState([])
    const [loading, setLoading] = useState(true)
    const [expanded, setExpanded] = useState({})

    useEffect(() => {
        if (!businessId) return
        let ignore = false
        api.get('/keywords/clusters', {params:{business_id:businessId}})
            .then(({data})=>{
                if(ignore)return
                setClusters(data.clusters)
                setExpanded(Object.fromEntries(data.clusters.map((_,i)=>[i,true])))
            })
            .catch(()=>{if(!ignore)toast.error('Failed to load keyword clusters')})
            .finally(()=>{if(!ignore)setLoading(false)})
        return ()=>{ignore=true}
    }, [businessId])

    const toggleExpand = (index) => {
        setExpanded(prev => ({
            ...prev,
            [index]: !prev[index],
        }))
    }

    if (loading) return <Loader />
    if (!clusters.length) return <p className="text-gray-500">No keyword clusters available.</p>

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Keyword Clusters ({clusters.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clusters.map((cluster, idx) => (
                    <Card key={idx} className="p-4">
                        <button type="button" aria-expanded={!!expanded[idx]}
                            className="flex w-full min-h-11 items-center justify-between cursor-pointer"
                            onClick={() => toggleExpand(idx)}
                        >
                            <span className="flex items-center space-x-2">
                                <TagIcon className="h-5 w-5 text-primary" />
                                <span className="font-medium">
                                    Cluster {idx + 1} ({cluster.length} keywords)
                                </span>
                            </span>
                            {expanded[idx] ? (
                                <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                            ) : (
                                <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                            )}
                        </button>
                        {expanded[idx] && (
                            <div className="mt-3 flex flex-wrap gap-2">
                                {cluster.map((kw, kidx) => (
                                    <span
                                        key={kidx}
                                        className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-3 py-1 rounded-full text-sm"
                                    >
                                        {kw}
                                    </span>
                                ))}
                            </div>
                        )}
                    </Card>
                ))}
            </div>
        </div>
    )
}

export default ClusterView
