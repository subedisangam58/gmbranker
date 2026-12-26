import {Plus} from 'lucide-react'
import {api} from '../services/api'
import {toast} from 'react-toastify'
// src/pages/Business.jsx
import { useState } from 'react'
import { useBusiness } from '../hooks/useBusiness'
import BusinessSearch from '../components/business/BusinessSearch'
import BusinessCard from '../components/business/BusinessCard'
import BusinessDetails from '../components/business/BusinessDetails'
import Loader from '../components/common/Loader'

const Business = () => {
    const { businesses, loadBusinesses, loading } = useBusiness()
    const [selected, setSelected] = useState(null)
    const [showAdd, setShowAdd] = useState(false)

    const refresh = async business => {
        try {
            await api.post('/businesses/'+business.id+'/refresh')
            await loadBusinesses()
            toast.success('Listing refreshed')
        } catch { toast.error('Could not refresh this listing') }
    }

    const handleAddSuccess = () => {
        setShowAdd(false)
        loadBusinesses()
    }

    return (
        <div className="space-y-6">
            <div className="heading">
                <div><h1>Businesses</h1><p>Open a listing to edit details or review its rankings.</p></div>
                <button
                    onClick={() => setShowAdd(true)}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <Plus/>Add business
                </button>
            </div>

            {showAdd && (
                <BusinessSearch
                    onClose={() => setShowAdd(false)}
                    onSuccess={handleAddSuccess}
                />
            )}

            {loading ? (
                <Loader />
            ) : businesses.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
                    <p className="text-gray-500 dark:text-gray-400">No businesses added yet.</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">
                        Click <span className="font-semibold">"Add Business"</span> to get started.
                    </p>
                </div>
            ) : (
                <div className="business-grid">
                    {businesses.map(biz => (
                        <BusinessCard key={biz.id} business={biz} onClick={()=>setSelected(biz)} onRefresh={()=>refresh(biz)}>
                        <details>
                            <summary>{biz.grid ? 'Custom grid' : 'Default scan grid'}</summary>
                            <form className="space-y-2" onSubmit={async event=>{
                                event.preventDefault()
                                const data=new FormData(event.currentTarget)
                                const grid=data.get('custom')?{radius:+data.get('radius'),step:+data.get('step')}:null
                                try {await api.put('/businesses/'+biz.id,{name:biz.name,grid});await loadBusinesses();toast.success('Grid saved')}
                                catch {toast.error('Could not save grid')}
                            }}>
                                <label className="block"><input name="custom" type="checkbox" defaultChecked={!!biz.grid}/> Override settings</label>
                                <label className="block">Radius in km <input type="number" min="1" max="10" name="radius" defaultValue={biz.grid?.radius??5} required/></label>
                                <label className="block">Step in km <input type="number" min="1" max="5" name="step" defaultValue={biz.grid?.step??1} required/></label>
                                <button className="text-primary">Save grid</button>
                            </form>
                        </details></BusinessCard>
                    ))}
                </div>
            )}

            {selected && (
                <BusinessDetails
                    business={businesses.find(b=>b.id===selected.id)}
                    isOpen={!!selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    )
}

export default Business
