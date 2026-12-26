import {ChartSpline} from 'lucide-react'
import {useState,useEffect} from 'react'
import {useBusiness} from '../hooks/useBusiness'
import {predictionService} from '../services/predictionService'
import {keywordService} from '../services/keywordService'
import PredictionChart from '../components/prediction/PredictionChart'
import RecommendationCard from '../components/prediction/RecommendationCard'

export default function Predictions(){
    const {selectedBusiness}=useBusiness()
    return <section className="space-y-5">
        <div className="heading"><div><h1>Predictions</h1><p>Estimate future rank from past scans of the same grid.</p></div></div>
        {selectedBusiness && <Forecast id={selectedBusiness.id} key={selectedBusiness.id}/>}
    </section>
}

function Forecast({id}){
    const [terms,setTerms]=useState([])
    const [keyword,setKeyword]=useState('')
    const [steps,setSteps]=useState(7)
    const [data,setData]=useState(null)
    useEffect(()=>{
        keywordService.getKeywords(id).then(items=>{setTerms(items);setKeyword(items[0]?.id || '')})
            .catch(()=>setData({message:'Could not load keywords.'}))
    },[id])
    useEffect(()=>{
        if(!keyword)return
        let ignore=false
        predictionService.getPrediction(id,keyword,steps).then(result=>{if(!ignore)setData(result)})
            .catch(()=>{if(!ignore)setData({message:'Unable to load prediction.'})})
        return ()=>{ignore=true}
    },[id,keyword,steps])
    return <>
        <div className="toolbar">
            <label>Keyword<select aria-label="Keyword" value={keyword} onChange={e=>{setData(null);setKeyword(e.target.value)}}>
                {terms.map(k=><option key={k.id} value={k.id}>{k.text}</option>)}
            </select></label>
            <label>Forecast horizon<select aria-label="Forecast horizon" value={steps} onChange={e=>{setData(null);setSteps(+e.target.value)}}>
                {[7,14,30].map(n=><option key={n} value={n}>{n} days</option>)}
            </select></label>
        </div>
        {data?.message?<section className="panel placeholder"><ChartSpline/><h2>Forecast unavailable</h2><p>{data.message}</p></section>:!data?<p>{keyword?'Calculating…':'Choose a tracked keyword.'}</p>:<>
            <p>Projected daily position where ranked. Lower is better. Days without ranked observations are excluded.</p>
            <PredictionChart {...data}/>
            <p>95% confidence interval for the fitted mean on {data.future_dates.at(-1)}: {data.mean_interval.at(-1).join(' – ')}. Assumes independent regression errors.</p>
            {data.excluded_days>0 && <p>Skipped {data.excluded_days} dates with different grid locations.</p>}
            <RecommendationCard data={data}/>
            {data.evaluation ? <p>Rolling backtest on {data.evaluation.samples} observations · MAE {data.evaluation.mae} · RMSE {data.evaluation.rmse} positions</p>
                :<p>Backtesting starts after four ranked dates.</p>}
        </>}
    </>
}
