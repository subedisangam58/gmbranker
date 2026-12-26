import {useState,useEffect} from 'react'
import {useBusiness} from '../hooks/useBusiness'
import CompetitorList from '../components/competitors/CompetitorList'
import CompetitorCard from '../components/competitors/CompetitorCard'
import CompetitorComparison from '../components/competitors/CompetitorComparison'
import {api} from '../services/api'
import {toast} from 'react-toastify'

export default function Competitors(){
    const {selectedBusiness}=useBusiness()
    return <div className="space-y-5">
        <div className="heading"><div><h1>Competitors</h1><p>Compare nearby listings and see who appears across your scan grid.</p></div></div>
        {selectedBusiness && <Compare key={selectedBusiness.id} target={selectedBusiness}/>}
    </div>
}
function Compare({target}){
    const [visibility,setVisibility]=useState([])
    const [items,setItems]=useState([])
    const [selected,setSelected]=useState(null)
    const [busy,setBusy]=useState(false)
    const path='/competitors/'+target.id
    useEffect(()=>{
        api.get(path+'/visibility').then(r=>setVisibility(r.data)).catch(()=>toast.error('Grid history unavailable'))
        api.get(path+'/history').then(r=>setItems(r.data)).catch(()=>toast.error('Could not load comparisons'))
    },[path])
    async function compare(event){
        event.preventDefault()
        const params=Object.fromEntries(new FormData(event.currentTarget))
        setBusy(true)
        try {
            await api.post(path+'/save',null,{params})
            setItems((await api.get(path+'/history')).data)
        } catch {toast.error('Could not complete comparison. Check map provider access.')}
        finally {setBusy(false)}
    }
    return <>
        <form className="flex flex-wrap gap-4 items-center" onSubmit={compare}>
            <label>Search keyword<input className="border p-2" aria-label="Search keyword" name="keyword" maxLength={255} placeholder="Business category"/></label>
            <label>Radius (m) <input className="border p-2" name="radius" type="number" min="100" max="50000" required defaultValue="5000"/></label>
            <label>Results <select name="k" defaultValue="5">{[3,5,7,10].map(k=><option key={k}>{k}</option>)}</select></label>
            <button disabled={busy} className="bg-blue-700 text-white px-4 py-2 rounded">{busy?'Comparing…':'Search and save'}</button>
        </form>
        <p>Similarity uses category, distance, rating and review count. Position refers to the first map results page at your business location.</p>
        <h2 className="font-semibold">Grid visibility by scan</h2>
        {!visibility.length && <p className="empty">Complete a ranking scan to compare geographic visibility.</p>}
        {visibility.map(v=><details key={v.id}>
            <summary>#{v.id} · {v.date.replace('T',' ').slice(0,16)}</summary>
            {v.keywords.map(g=><section key={g.keyword} className="bg-white rounded p-4 overflow-auto">
                <h3 className="font-bold">{g.keyword}</h3>
                <table className="w-full text-left"><thead><tr><th>Business</th><th>Mean rank</th><th>Coverage</th><th>Visibility</th></tr></thead>
                <tbody>{[g.target,...g.competitors].map((c,i)=><tr key={c.id}>
                    <td>{i===0?'Your business':c.name}</td><td>{c.rank??'—'}</td><td>{(c.coverage*100).toFixed(1)}%</td><td>{(c.visibility*100).toFixed(1)}%</td>
                </tr>)}</tbody></table>
            </section>)}
        </details>)}
        <h2 className="font-semibold">Saved comparisons</h2>
        {!items.length && <p className="empty">Search above to save your first comparison.</p>}
        {items.map((snapshot,i)=><details key={snapshot.id} open={i===0}>
            <summary>{snapshot.created_at.replace('T',' ').slice(0,16)} · {snapshot.keyword} · {snapshot.radius} m</summary>
            {!snapshot.results.length && <p>No matches within this radius.</p>}
            <CompetitorList>{snapshot.results.map(c=><CompetitorCard key={c.id} competitor={c} onClick={()=>setSelected(c)}/>)}</CompetitorList>
        </details>)}
        {selected && <CompetitorComparison target={target} competitor={selected} onClose={()=>setSelected(null)}/>}
    </>
}
