import { useState, useEffect } from 'react'
import { useBusiness } from '../../hooks/useBusiness'
import { useRanking } from '../../hooks/useRanking'
import { keywordService } from '../../services/keywordService'
import Button from '../common/Button'
import Loader from '../common/Loader'
import { toast } from 'react-toastify'
import {
    BuildingOfficeIcon, MapPinIcon, PhoneIcon, GlobeAltIcon,
    StarIcon, TagIcon, ChartBarIcon
} from '@heroicons/react/24/outline'
import RankingHistory from '../ranking/RankingHistory'
import KeywordTable from '../keywords/KeywordTable'

const BusinessProfile = ({ business }) => {
    const { updateBusiness } = useBusiness()
    const { rankings, loadRankings, loading: rankingLoading } = useRanking()
    const [keywords, setKeywords] = useState([])
    const [keywordLoading, setKeywordLoading] = useState(false)
    const [activeTab, setActiveTab] = useState('info')
    const [editing, setEditing] = useState(false)
    const [formData, setFormData] = useState({
        name: business.name || '',
        address: business.address || '',
        phone: business.phone || '',
        website: business.website || '',
    })

    const fetchKeywords = async (businessId) => {
        setKeywordLoading(true)
        try {
            const data = await keywordService.getKeywords(businessId)
            setKeywords(data)
        } catch {
            toast.error('Failed to load keywords')
        } finally {
            setKeywordLoading(false)
        }
    }

    useEffect(() => {
        const id=business?.id
        if(!id) return
        const timer=setTimeout(()=>{
            fetchKeywords(id)
            loadRankings(id)
        },0)
        return ()=>clearTimeout(timer)
    }, [business?.id,loadRankings])

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSave = async () => {
        try {
            await updateBusiness(business.id, formData)
            toast.success('Business updated successfully')
            setEditing(false)
        } catch {
            toast.error('Failed to update business')
        }
    }

    const tabs = [
        { id: 'info', label: 'Information', icon: BuildingOfficeIcon },
        { id: 'keywords', label: 'Keywords', icon: TagIcon },
        { id: 'rankings', label: 'Rankings', icon: ChartBarIcon },
    ]

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
            {/* Tab Navigation */}
            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="flex flex-wrap gap-2 p-3" aria-label="Tabs">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            aria-pressed={activeTab===tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`
                flex items-center px-3 py-2 text-sm font-medium border-b-2 transition-colors
                ${activeTab === tab.id
                                    ? 'border-primary text-primary dark:text-primary-light'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                }
              `}
                        >
                            <tab.icon className="h-5 w-5 mr-2" />
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Tab Content */}
            <div className="p-6">
                {activeTab === 'info' && (
                    <div className="space-y-6">
                        {!editing ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <div className="flex items-center text-gray-600 dark:text-gray-300">
                                        <MapPinIcon className="h-5 w-5 mr-2 text-primary" />
                                        <span>{business.address || 'No address provided'}</span>
                                    </div>
                                    <div className="flex items-center text-gray-600 dark:text-gray-300 mt-2">
                                        <PhoneIcon className="h-5 w-5 mr-2 text-primary" />
                                        <span>{business.phone || 'No phone'}</span>
                                    </div>
                                    <div className="flex items-center text-gray-600 dark:text-gray-300 mt-2">
                                        <GlobeAltIcon className="h-5 w-5 mr-2 text-primary" />
                                        <a href={business.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                            {business.website || 'No website'}
                                        </a>
                                    </div>
                                </div>
                                <div>
                                    <div className="flex items-center text-gray-600 dark:text-gray-300">
                                        <StarIcon className="h-5 w-5 mr-2 text-yellow-400" />
                                        <span>{business.rating ? business.rating.toFixed(1) : 'N/A'} ({business.total_reviews || 0} reviews)</span>
                                    </div>
                                    <div className="flex items-center text-gray-600 dark:text-gray-300 mt-2">
                                        <TagIcon className="h-5 w-5 mr-2 text-primary" />
                                        <span className="flex flex-wrap gap-1">
                                            {business.categories?.length > 0
                                                ? business.categories.map((cat, idx) => (
                                                    <span key={idx} className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full text-xs">
                                                        {cat}
                                                    </span>
                                                ))
                                                : 'No categories'
                                            }
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <form className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="edit-name">Name</label>
                                        <input type="text" id="edit-name" name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="edit-address">Address</label>
                                        <input type="text" id="edit-address" name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white"
                                    />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="edit-phone">Phone</label>
                                        <input type="text" id="edit-phone" name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="edit-website">Website</label>
                                        <input type="url" id="edit-website" name="website"
                                            value={formData.website}
                                            onChange={handleInputChange}
                                            className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white"
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                                    <Button onClick={handleSave}>Save</Button>
                                </div>
                            </form>
                        )}
                        {!editing && (
                            <div className="flex justify-end">
                                <Button variant="secondary" onClick={() => setEditing(true)}>Edit Business</Button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'keywords' && (
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">Keywords</h3>
                            <span className="text-sm text-gray-500">{keywords.length} total</span>
                        </div>
                        {keywordLoading ? (
                            <Loader />
                        ) : (
                            <KeywordTable
                                keywords={keywords}
                                onDelete={async (id) => {
                                    try { await keywordService.deleteKeyword(id) }
                                    catch { toast.error('Could not delete keyword'); return }
                                    loadRankings(business.id)
                                    fetchKeywords(business.id)
                                }}
                            />
                        )}
                    </div>
                )}

                {activeTab === 'rankings' && (
                    <div>
                        <h3 className="text-lg font-semibold mb-4">Ranking History</h3>
                        {rankingLoading ? (
                            <Loader />
                        ) : (
                            <RankingHistory rankings={rankings.filter(r=>r.business_id===business.id)} businessId={business.id} />
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default BusinessProfile
