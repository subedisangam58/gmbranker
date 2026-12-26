import NearbyRankings from '../components/ranking/NearbyRankings'
import {ScanLine,RefreshCw,Square} from 'lucide-react'
import {useState,useEffect} from 'react'
import {useBusiness} from '../hooks/useBusiness'
import {useRanking} from '../hooks/useRanking'
import {api} from '../services/api'
import {toast} from 'react-toastify'
import GeoGrid from '../components/ranking/GeoGrid'
import HeatMap from '../components/ranking/HeatMap'
import RankingHistory from '../components/ranking/RankingHistory'
import RankTable from '../components/ranking/RankTable'
import RankFilters from '../components/ranking/RankFilters'

export default function Ranking(){
    const {selectedBusiness} = useBusiness()
    return <div className="space-y-5">
        <div className="heading"><div><h1>Rankings</h1><p>Explore local positions by keyword, date and map location.</p></div></div>
        {selectedBusiness && <Scans key={selectedBusiness.id} business={selectedBusiness}/>}
    </div>
}

function Scans({business}) {
    const id = business.id
    const {rankings,loadRankings,loading} = useRanking()
    const [filters,setFilters] = useState({})
    const [scans,setScans] = useState([])
    const [names,setNames] = useState({})
    const [refresh,setRefresh] = useState(0)
    const [busy,setBusy] = useState(false)
    const [page,setPage] = useState(0)
    const [scanId,setScanId] = useState('')
    const active = scans.find(s=>['queued','running'].includes(s.status))
    const latest = scans.find(s=>s.status==='completed')?.id
    useEffect(()=>{
        let timer, closed=false
        async function poll(){
            try {
                const {data}=await api.get('/rankings/scans',{params:{business_id:id}})
                if(closed) return
                setScans(data)
                if(data.some(s=>['queued','running'].includes(s.status))) timer=setTimeout(poll,2500)
            } catch {if(!closed) toast.error('Cannot read scan status. Refresh to retry.')}
        }
        poll()
        return ()=>{closed=true;clearTimeout(timer)}
    },[id,refresh])
    useEffect(()=>{
        api.get('/keywords/business/'+id).then(({data})=>setNames(Object.fromEntries(data.map(k=>[k.id,k.archived?k.text+' (archived #'+k.id+')':k.text]))))
            .catch(()=>toast.error('Keyword labels unavailable'))
    },[id])
    useEffect(()=>{
        loadRankings(id,filters.keywordId,filters.startDate,filters.endDate)
    },[id,filters,latest,refresh,loadRankings])
    async function action(){
        setBusy(true)
        try {
            if(active) await api.delete('/rankings/scans/'+active.id)
            else await api.post('/rankings/scan/'+id)
            setScanId('')
            setPage(0)
        } catch(error) {
            const detail=error.response?.data?.detail
            toast.error(typeof detail==='string'?detail:'Scan request failed')
        } finally {setBusy(false);setRefresh(n=>n+1)}
    }
    const rows=rankings.filter(r=>r.business_id===id && (!scanId || String(r.scan_id)===scanId))
    const points=rows.filter(r=>r.scan_id===rows[0]?.scan_id && r.rank_date===rows[0]?.rank_date && r.keyword_id===rows[0]?.keyword_id)
    const start=Math.min(page*100, Math.max(0,Math.floor((rows.length-1)/100)*100))
    return <>
        <div className="toolbar scan-actions">
            <button disabled={busy} onClick={action} className="bg-blue-700 rounded px-4 py-2 text-white">{active?<Square/>:<ScanLine/>}{active?'Cancel scan':'Scan now'}</button>
            <button onClick={()=>setRefresh(n=>n+1)}><RefreshCw/>Refresh</button>
            {active && <span role="status">{active.status} · {active.completed}/{active.total} ({Math.round(100*active.completed/active.total)}%)</span>}
            <select aria-label="Scan history" value={scanId} onChange={e=>{setScanId(e.target.value);setPage(0)}}>
                <option value="">All scans</option>
                {scans.map(s=><option key={s.id} value={s.id} disabled={s.status!=='completed'}>
                    #{s.id} · {s.created_at.replace('T',' ').slice(0,16)} · {s.status} · {s.completed}/{s.total}
                </option>)}
            </select>
        </div>
        {scans[0]?.status==='failed' && <p role="alert">Latest scan failed. Check map provider access and quota, then retry. No partial rankings were saved.</p>}
        <p className="note">Each keyword uses one search per grid point. Unranked means the listing was absent from the first page.</p>
        <RankFilters businessId={id} onFilterChange={value=>{setFilters(value);setPage(0)}}/>
        {loading?<p>Loading rankings…</p>:!rows.length?<p className="empty">No observations for this selection. Try another date range or run a new scan.</p>:<>
            <p>Map for {names[points[0].keyword_id]} on {points[0].rank_date}. Filter by keyword to change the map.</p>
            <div key={points[0].id} className="grid gap-4 lg:grid-cols-2">
                <GeoGrid rankings={points} centerLat={business.lat} centerLng={business.lng}/>
                <HeatMap rankings={points} centerLat={business.lat} centerLng={business.lng}/>
            </div>
        </>}
        <NearbyRankings business={business}/>
        {!loading && rows.length>0 && <>
            <RankingHistory rankings={rows}/>
            <div className="flex gap-4"><button disabled={!start} onClick={()=>setPage(start/100-1)}>Previous</button>
                {start+1}–{Math.min(start+100,rows.length)} of {rows.length}
                <button disabled={start+100>=rows.length} onClick={()=>setPage(start/100+1)}>Next</button></div>
            <RankTable rankings={rows.slice(start,start+100)} keywordMap={names}/>
        </>}
    </>
}
