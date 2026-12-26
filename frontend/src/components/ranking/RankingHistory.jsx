import 'chart.js/auto'
import {Line} from 'react-chartjs-2'
import {daily} from '../../utils/metrics'
import {useTheme} from '../../context/contexts'
import {useState} from 'react'

export default function RankingHistory({rankings}){
    const days=daily(rankings)
    const {theme}=useTheme()
    const [rank,setRank]=useState(true)
    const dark=theme==='dark'
    const color=dark?'#becde1':'#5b6980'
    const stroke=rank?(dark?'#ff9178':'#da452b'):(dark?'#65e1c8':'#067969')
    const values=days.map(d=>rank?d.rank:d.visibility==null?null:Number((100*d.visibility).toFixed(1)))
    const label=rank?'Average rank':'Visibility %'
    return <section className="panel history">
        <div className="panel-head">
            <h2>Performance trend</h2>
            <div className="segments"><button aria-pressed={rank} onClick={()=>setRank(true)}>Rank</button><button aria-pressed={!rank} onClick={()=>setRank(false)}>Visibility</button></div>
        </div>
        <p>Latest scan per day · {rank?'Lower numbers are better':'Higher visibility is better'}</p>
        {days.length===1 ? <div className="snapshot">
            <time>{days[0].day}</time>
            <b>{values[0]==null?'Unranked':rank?'#'+values[0]:values[0]+'%'}</b>
            <p>{label} · {rank?'Lower is better':'Higher is better'}</p>
            <p>Scan on another day to see a trend.</p>
        </div>:<div className="plot">
            <Line role="img" aria-label={label+' across '+days.length+' dates'} data={{
                labels:days.map(d=>new Date(d.day+'T12:00:00').toLocaleDateString('en',{month:'short',day:'numeric'})),
                datasets:[{label,data:values,borderColor:stroke,pointBackgroundColor:stroke,pointRadius:days.length>14?1:4,
                    pointHoverRadius:6,borderWidth:2.6,tension:.25,fill:'start',backgroundColor:({chart})=>{
                        const fade=chart.ctx.createLinearGradient(0,0,0,chart.height||250)
                        fade.addColorStop(0,stroke+'35');fade.addColorStop(1,stroke+'00');return fade
                    }}]
            }} options={{animation:false,maintainAspectRatio:false,interaction:{intersect:false,mode:'index'},
              plugins:{legend:{display:false}},scales:{
                y:{reverse:rank,min:rank?1:0,suggestedMax:rank?5:100,ticks:{color,maxTicksLimit:6,precision:0,callback:v=>rank?'#'+v:v+'%'},grid:{color:color+'22'},border:{display:false}},
                x:{offset:days.length===1,grid:{display:false},border:{display:false},ticks:{color,maxRotation:0,maxTicksLimit:6}}
              }}}/>
        </div>}
        <details><summary>View daily values</summary>
          {days.map((d,i)=><p key={d.day}>{d.day} · {label} {values[i]??'—'}</p>)}
        </details>
    </section>
}
