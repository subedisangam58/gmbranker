import ModalFrame from '../components/common/ModalFrame'
import {api} from '../services/api'
import {toast} from 'react-toastify'
import { useState, useEffect } from 'react'
import { useBusiness } from '../hooks/useBusiness'
import { useRanking } from '../hooks/useRanking'
import KeywordTable from '../components/keywords/KeywordTable'
import KeywordForm from '../components/keywords/KeywordForm'
import ClusterView from '../components/keywords/ClusterView'
import KeywordStats from '../components/keywords/KeywordStats'
import { keywordService } from '../services/keywordService'

function Keywords(){
    const {selectedBusiness}=useBusiness()
    return <KeywordPanel key={selectedBusiness?.id}/>
}

const KeywordPanel = () => {
    const { businesses, selectedBusiness } = useBusiness()
    const { rankings, loadRankings } = useRanking()
    const [keywords, setKeywords] = useState([])
    const [loading, setLoading] = useState(false)
    const [editing,edit]=useState(null)
    const [issue,setIssue]=useState('')
    const [showCluster, setShowCluster] = useState(false)

    const fetchKeywords = async (businessId) => {
        setLoading(true)
        try {
            const data = await keywordService.getKeywords(businessId)
            setKeywords(data)
        } catch {
            toast.error('Could not load keywords')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const id=selectedBusiness?.id
        if(!id) return
        const timer=setTimeout(()=>{
            fetchKeywords(id)
            loadRankings(id)
        },0)
        return ()=>clearTimeout(timer)
    }, [selectedBusiness?.id,loadRankings])

    const handleAdd = async (text) => {
        if (!selectedBusiness) {
            console.warn('No business selected')
            return
        }
        await keywordService.addKeyword(selectedBusiness.id, text)
        fetchKeywords(selectedBusiness.id)
        loadRankings(selectedBusiness.id)   // refresh rankings after keyword addition
    }

    return (
        <div className="space-y-6">
            <div className="heading">
                <div><h1>Keywords</h1><p>Choose the searches you want to measure at each location.</p></div>
                <div className="space-x-2">
                    <button
                        onClick={() => setShowCluster(!showCluster)}
                        className="px-4 py-2 bg-secondary text-white rounded-lg"
                    >
                        {showCluster ? 'Hide Clusters' : 'Show Clusters'}
                    </button>
                </div>
            </div>

            {businesses.length === 0 ? (
                <p>Please add a business first.</p>
            ) : (
                <>


                    <section className="panel term-panel">
                    <div className="flex gap-2 flex-wrap suggestions">
                        {(selectedBusiness?.categories||[]).filter(c=>!['point_of_interest','establishment'].includes(c))
                            .flatMap(c=>[c.replaceAll('_',' '),c.replaceAll('_',' ')+' near me'])
                            .filter(t=>!keywords.some(k=>k.text.toLowerCase()===t.toLowerCase())).map(t=>
                                <button key={t} className="border rounded-full px-3 py-1" onClick={()=>handleAdd(t).catch(()=>toast.error('Unable to add suggestion'))}>+ {t}</button>)}
                    </div>
                    <KeywordForm onAdd={handleAdd} onBulk={async items=>{
                        await api.post('/keywords/bulk',items.map(text=>({text})),{params:{business_id:selectedBusiness.id}})
                        fetchKeywords(selectedBusiness.id)
                    }} />
                    <details><summary>Import from a text or CSV file</summary><label className="keyword-import">Up to 100 terms, one per line
                        <input type="file" accept=".txt,.csv" onChange={async e=>{
                            const file=e.target.files[0]
                            e.target.value=''
                            if(!file || !selectedBusiness) return
                            const rows=(await file.text()).split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
                            try {
                                await api.post('/keywords/bulk',rows.map(text=>({text})),{params:{business_id:selectedBusiness.id}})
                                fetchKeywords(selectedBusiness.id)
                            } catch {toast.error('Import failed. Check duplicates and term lengths.')}
                        }}/>
                    </label></details></section>


                    <KeywordStats keywords={keywords.filter(k=>!k.archived)} rankings={rankings.filter(r=>r.business_id===selectedBusiness?.id && keywords.some(k=>k.id===r.keyword_id && !k.archived))} />

                    {showCluster && <ClusterView key={selectedBusiness.id+JSON.stringify(keywords)} businessId={selectedBusiness?.id} />}

                    {editing && <ModalFrame title={editing.volume?'Monthly searches':'Edit keyword'} onClose={()=>edit(null)}>
                        <form onSubmit={async event=>{
                            event.preventDefault()
                            const input=new FormData(event.currentTarget).get('value').trim()
                            const body=editing.volume?{text:editing.text,monthly_volume:input?Number(input):null}:{text:input}
                            try{
                                await api.put('/keywords/'+editing.id,body)
                                edit(null)
                                fetchKeywords(selectedBusiness.id)
                            }catch(error){
                                const message=error.response?.data?.detail
                                setIssue(typeof message==='string'?message:'Review this value and try again.')
                            }
                        }}>
                            <label>{editing.volume?'Estimated monthly searches for '+editing.text:'Keyword'}
                                <input className="block w-full mt-2 mb-4" autoFocus required={!editing.volume} name="value"
                                    type={editing.volume?'number':'text'} min="0" max="2147483647" maxLength={255}
                                    defaultValue={editing.volume?editing.monthly_volume??'':editing.text}/>
                            </label>
                            {issue&&<p role="alert">{issue}</p>}
                            <button type="submit" className="mt-3">Save changes</button>
                        </form>
                    </ModalFrame>}
                    <KeywordTable
                        keywords={keywords}
                        loading={loading}
                        onVolume={kw=>{setIssue('');edit({...kw,volume:true})}}
                        onEdit={kw=>{setIssue('');edit(kw)}}
                        onDelete={async (id) => {
                            try { await keywordService.deleteKeyword(id) } catch { toast.error('Could not delete keyword'); return }
                            fetchKeywords(selectedBusiness.id)
                            loadRankings(selectedBusiness.id)   // refresh rankings after deletion
                        }}
                    />
                </>
            )}
        </div>
    )
}

export default Keywords
