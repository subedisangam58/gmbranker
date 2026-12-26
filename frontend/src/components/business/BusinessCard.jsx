import {useState} from 'react'
import {MapPin,Star,Store,ChevronRight,Trash2} from 'lucide-react'
import {toast} from 'react-toastify'
import {useBusiness} from '../../hooks/useBusiness'

export default function BusinessCard({business,onClick,onRefresh,children}){
    const [busy,setBusy]=useState(false)
    const {deleteBusiness,selectedBusiness,setSelectedBusiness}=useBusiness()
    async function remove(){
        if(!window.confirm('Delete '+business.name+' and all its saved tracking data?')) return
        setBusy(true)
        try{await deleteBusiness(business.id);toast.success('Business deleted')}
        catch{toast.error('Could not delete this business')}
        finally{setBusy(false)}
    }
    return <article className="business-tile panel">
        <button className="bare business-title" onClick={onClick}><span className="iconbox"><Store/></span><b>{business.name}</b><ChevronRight/></button>
        <p className="about"><MapPin/>{business.address||'No address listed'}</p>
        <div className="rating-line"><Star/>{business.rating||'No rating'} · {(business.total_reviews||0).toLocaleString()} reviews</div>
        {children}
        <div className="tools">
            <button onClick={()=>setSelectedBusiness(business)} aria-pressed={business.id===selectedBusiness?.id}>
                {business.id===selectedBusiness?.id?'Selected':'Select'}
            </button>
            <button onClick={onRefresh}>Refresh from Google</button>
            <button className="text-red-600" aria-label={'Delete '+business.name} disabled={busy} onClick={remove}><Trash2/></button>
        </div>
    </article>
}
