import {Files, FilePlus2} from 'lucide-react'
import {useEffect,useState} from 'react'
import {useBusiness} from '../hooks/useBusiness'
import {api} from '../services/api'
import {toast} from 'react-toastify'
import ExportPDF from '../components/reports/ExportPDF'
import ExportExcel from '../components/reports/ExportExcel'

export default function Reports(){
    const {selectedBusiness}=useBusiness()
    return <div className="space-y-6">
        <div className="heading"><div><h1>Reports</h1><p>Save a performance snapshot and export it for your team.</p></div></div>
        {selectedBusiness && <Period key={selectedBusiness.id} id={selectedBusiness.id}/>}
    </div>
}

function csv(data){
    const quote=value=>'"'+String(value??'').replaceAll('"','""').replace(/^(?=[=+@\-\s])/,"'")+'"'
    const rows=Object.entries(data).map(([key,value])=>[key,typeof value==='object'?JSON.stringify(value):value])
    const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv'}))
    const link=document.createElement('a')
    link.href=url
    link.download='rankings.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function Period({id}){
    const [reports,setReports]=useState([])
    const [terms,setTerms]=useState([])
    const [busy,setBusy]=useState(true)
    const [keyword,setKeyword]=useState('')
    const [start,setStart]=useState(()=>new Date(Date.now()-29*86400000).toISOString().slice(0,10))
    const [end,setEnd]=useState(new Date().toISOString().slice(0,10))
    useEffect(()=>{
        Promise.all([api.get('/reports/'),api.get('/keywords/business/'+id)])
            .then(([r,k])=>{setReports(r.data.filter(x=>x.business_id===id));setTerms(k.data)})
            .catch(()=>toast.error('Could not load reports')).finally(()=>setBusy(false))
    },[id])
    async function generate(event){
        event.preventDefault()
        setBusy(true)
        try {
            const {data}=await api.post('/reports/',{business_id:id,start,end,keyword_id:keyword||null})
            setReports(prev=>[data,...prev])
        } catch {toast.error('Could not generate report')}
        finally {setBusy(false)}
    }
    async function remove(report){
        if(!window.confirm('Delete this report?'))return
        try {
            await api.delete('/reports/'+report.id)
            setReports(prev=>prev.filter(r=>r.id!==report.id))
        } catch {toast.error('Could not delete report')}
    }
    return <>
        <form onSubmit={generate} className="flex flex-wrap items-center gap-4">
            <label>From <input required type="date" value={start} max={end} onChange={e=>setStart(e.target.value)}/></label>
            <label>Through <input required type="date" value={end} min={start} onChange={e=>setEnd(e.target.value)}/></label>
            <label>Keyword<select aria-label="Keyword" value={keyword} onChange={e=>setKeyword(e.target.value)}>
                <option value="">All keywords</option>
                {terms.map(k=><option key={k.id} value={k.id}>{k.text}{k.archived?' (archived #'+k.id+')':''}</option>)}
            </select></label>
            <button disabled={busy} className="bg-blue-700 text-white px-4 py-2 rounded"><FilePlus2/>Generate report</button>
        </form>
        {busy && <p>Loading…</p>}
        {!busy && !reports.length && <section className="panel placeholder"><Files/><h2>No reports yet</h2><p>Choose a date range above to generate your first report.</p></section>}
        {reports.map(r=><article className="bg-white rounded-lg shadow-sm p-5 space-y-3" key={r.id}>
            <h2 className="font-semibold">{r.title}</h2>
            {r.data?.version===2?<>
                <div className="summary-stat"><strong>{r.data.average_rank==null?'—':'#'+r.data.average_rank}</strong> average rank · Ranked at {r.data.ranked} of {r.data.samples} points</div>
                {r.data.legacy_samples && <p>Older scans omitted unranked locations.</p>}
                <details><summary>View metrics</summary>
                    <dl className="report-list">
                        <dt>Previous average</dt><dd>{r.data.previous_average??'—'}</dd>
                        <dt>Coverage</dt><dd>{r.data.coverage==null?'—':(r.data.coverage*100).toFixed(1)+'%'}</dd>
                        <dt>Previous coverage</dt><dd>{r.data.previous_coverage==null?'—':(r.data.previous_coverage*100).toFixed(1)+'%'}</dd>
                        <dt>Forecast</dt><dd>{r.data.prediction?.forecast?.join(' → ')||'More history needed'}</dd>
                    </dl>
                    <div className="overflow-auto mt-4">
                      <table className="w-full text-left"><thead><tr><th>Keyword</th><th>Average rank</th></tr></thead>
                      <tbody>{Object.entries(r.data.keywords||{}).map(([term,rank])=><tr key={term}><td>{term}</td><td>{rank??'Unranked'}</td></tr>)}</tbody></table>
                      <table className="w-full text-left mt-4"><thead><tr><th>Date</th><th>Rank</th><th>Visibility</th></tr></thead>
                      <tbody>{r.data.days?.map((day,i)=><tr key={day}><td>{day}</td><td>{r.data.daily_rank[i]??'—'}</td><td>{r.data.visibility_trend[i]==null?'—':(100*r.data.visibility_trend[i]).toFixed(1)+'%'}</td></tr>)}</tbody></table>
                    </div>
                    <p className="mt-4">Export the full report for moving averages, forecasts and any saved competitor snapshot.</p>
                </details>
                <div className="report-exports"><ExportPDF data={r.data}/><ExportExcel data={r.data}/>
                    <button onClick={()=>csv(r.data)}>CSV</button></div>
            </>:<p>Legacy report may contain sample values. Generate a new report before exporting.</p>}
            <button className="text-red-600" onClick={()=>remove(r)}>Delete report</button>
        </article>)}
    </>
}
