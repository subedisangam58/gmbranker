import {Link} from 'react-router-dom'
import {ArrowUpRight, ArrowRight, ScanLine, Tags, Trophy, MapPinned, Eye, Activity, CalendarDays} from 'lucide-react'
import {useState,useEffect} from 'react'
import {useBusiness} from '../hooks/useBusiness'
import {useRanking} from '../hooks/useRanking'
import RankingHistory from '../components/ranking/RankingHistory'
import {api} from '../services/api'
import {avg,daily} from '../utils/metrics'
import {toast} from 'react-toastify'

export default function Dashboard(){
    const {selectedBusiness}=useBusiness()
    return <div className="space-y-5">

        {selectedBusiness && <Summary key={selectedBusiness.id} id={selectedBusiness.id}/>}
    </div>
}

function Summary({id}){
    const {loadRankings, rankings, loading}=useRanking()
    const [keywords,setKeywords]=useState([])
    const [activity,setActivity]=useState([])
    const [end,setEnd]=useState(new Date().toISOString().slice(0,10))
    const [length,setLength]=useState(30)
    const dateBefore=n=>new Date(Date.parse(end || new Date().toISOString())-86400000*n).toISOString().slice(0,10)
    const start=dateBefore(length-1)
    const previous=dateBefore(length*2-1)
    useEffect(()=>{
        Promise.all([api.get('/keywords/business/'+id),api.get('/dashboard/activities',{params:{business_id:id}})])
            .then(([k,a])=>{setKeywords(k.data.filter(term=>!term.archived));setActivity(a.data)})
            .catch(()=>toast.error('Could not load activity'))
    },[id])
    useEffect(()=>{loadRankings(id,null,previous,end)},[id,previous,end,loadRankings])
    const active=new Set(keywords.map(k=>k.id))
    const rows=rankings.filter(r=>active.has(r.keyword_id) && r.business_id===id && r.rank_date>=previous && r.rank_date<=end)
    const days=daily(rows)
    const current=days.filter(d=>d.day>=start).flatMap(d=>d.points)
    const prior=days.filter(d=>d.day<start).flatMap(d=>d.points)
    const meanRank=points=>avg(points.map(p=>p.rank))
    const rank=meanRank(current), old=meanRank(prior)
    const diff=rank!=null && old!=null ? Number((old-rank).toFixed(2)):null
    const percent=n=>n==null?'—':(n*100).toFixed(1)+'%'
    const performance=keywords.map(k=>({...k,value:meanRank(current.filter(p=>p.keyword_id===k.id)),
        previous:meanRank(prior.filter(p=>p.keyword_id===k.id))})).sort((a,b)=>(a.value??Infinity)-(b.value??Infinity))
    const groups=[
        ['Top 3',current.filter(p=>p.rank!=null && p.rank<=3).length],
        ['Positions 4–10',current.filter(p=>p.rank>=4 && p.rank<=10).length],
        ['Below 10',current.filter(p=>p.rank>10).length],
        ['Unranked',current.filter(p=>p.rank==null).length]
    ]
    let offset=0
    const slices=groups.map(([,count],i)=>{
        const from=offset
        offset+=count/(current.length||1)*100
        return 'var(--slice'+i+') '+from+'% '+offset+'%'
    })
    const data=[
        [Tags,'Tracked keywords',keywords.length,'Manage keywords','/keywords'],
        [Trophy,'Average rank',rank==null?'—':'#'+rank,diff==null?'Ranked points only':!diff?'No change':Math.abs(diff)+(diff>0?' better':' worse')+' vs. prior period'],
        [MapPinned,'Map coverage',percent(avg(current.map(p=>Number(p.rank!=null)))),'Share of points ranked'],
        [Eye,'Visibility',percent(avg(current.map(p=>p.visibility_score))),'Weighted by position']
    ]
    return <>
        <div className="heading">
            <div><h1>Dashboard</h1><p>Local search performance across your map grid.</p></div>
            <Link className="action" to="/ranking"><ScanLine/>Open scans</Link>
        </div>
        <div className="dates">
            <div className="segments">{[7,30,90].map(n=><button key={n} aria-pressed={length===n} onClick={()=>setLength(n)}>{n} days</button>)}</div>
            <label><CalendarDays/>Ending<input type="date" value={end} onChange={e=>{if(e.target.value)setEnd(e.target.value)}}/></label>
        </div>
        {loading ? <p role="status">Loading rankings…</p> : <>
            <div className="kpis">
              {data.map(([Icon,label,value,hint,link])=><div key={label} className="panel">
                <div><i><Icon/></i>{label}</div><strong>{value}</strong>
                {link?<Link to={link}>{hint}<ArrowUpRight/></Link>:<small>{hint}</small>}
              </div>)}
            </div>
            {current.some(p=>p.scan_id==null) && <p className="note">Older scans omitted unranked points. Coverage may be overstated.</p>}
            {current.length?<div className="split">
                <RankingHistory rankings={current}/>
                <section className="panel breakdown">
                    <h2>Rank distribution</h2>
                    <div className="donut" style={{background:'conic-gradient('+slices.join(',')+')'}}><div><strong>{current.length.toLocaleString()}</strong>points</div></div>
                    {groups.map(([name,count],i)=><div className="bucket" key={name}><i style={{background:'var(--slice'+i+')'}}/>{name}<b>{count.toLocaleString()}</b></div>)}
                </section>
            </div>:<section className="panel empty-chart"><ScanLine/><h2>No scans in this period</h2><p>{keywords.length?'Try an earlier date or run a new scan.':'Add keywords to start tracking your map visibility.'}</p>
                <Link className="panel-link" to={keywords.length?'/ranking':'/keywords'}>{keywords.length?'Go to rankings':'Add keywords'}<ArrowRight/></Link></section>}
            <div className="split">
                <section className="panel performance">
                    <div className="panel-head"><h2>Keyword performance</h2><Link to="/keywords" aria-label="Manage keywords"><ArrowUpRight/></Link></div>
                    <table className="w-full text-left"><thead><tr><th>Keyword</th><th>Avg. rank</th><th>Previous</th></tr></thead>
                    <tbody>{performance.map(k=><tr key={k.id}><td>{k.text}</td><td>{k.value??'—'}</td><td>{k.previous??'—'}</td></tr>)}</tbody></table>
                    {!performance.length && <p>No tracked keywords.</p>}
                </section>
                <section className="panel activity"><h2>Recent activity</h2>
                    {activity.map((a,i)=><div key={i}><Activity/><span>{a.message}<time>{a.time.replace('T',' ').slice(0,16)}</time></span></div>)}
                    {!activity.length && <p>New keywords, scans and reports will appear here.</p>}
                </section>
            </div>
        </>}
    </>
}
