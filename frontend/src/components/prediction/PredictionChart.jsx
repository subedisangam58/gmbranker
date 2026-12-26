import 'chart.js/auto'
import {Line} from 'react-chartjs-2'
import {useTheme} from '../../context/contexts'
export default function PredictionChart({historical,forecast,dates,future_dates}){
    const {theme}=useTheme()
    const color=theme==='dark'?'#c5d0e2':'#525f73'
    const data={
        labels:[...dates,...future_dates],
        datasets:[
            {label:'Observed',data:historical,borderColor:theme==='dark'?'#8bbaff':'#345fac',tension:.2},
            {label:'Projected',data:[...Array(Math.max(historical.length-1,0)).fill(null),historical.at(-1),...forecast],
             borderColor:theme==='dark'?'#ff967f':'#cf4025',borderDash:[6,4]}
        ]
    }
    return <section className="panel"><h2>Rank forecast</h2><div className="plot"><Line data={data} aria-label="Historical and forecast rank by date"
        options={{animation:false,maintainAspectRatio:false,plugins:{legend:{labels:{color}}},scales:{
            x:{ticks:{color,maxTicksLimit:6,maxRotation:0},grid:{display:false}},
            y:{reverse:true,min:1,ticks:{color,precision:0},grid:{color:color+'22'}}}}}/></div>
        <details><summary>View forecast by date</summary>{future_dates.map((day,i)=><p key={day}>{day} · #{forecast[i]}</p>)}</details></section>
}
