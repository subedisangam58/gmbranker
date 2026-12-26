import {useState} from 'react'
import {Plus} from 'lucide-react'
import {toast} from 'react-toastify'

export default function KeywordForm({onAdd,onBulk}){
    const [text,setText]=useState('')
    const [busy,setBusy]=useState(false)
    const [error,setError]=useState('')
    const items=text.split(/[,\n]+/).map(s=>s.trim()).filter(Boolean)
    async function submit(e){
        e.preventDefault()
        if(!items.length||busy)return
        setBusy(true)
        setError('')
        try{
            if(items.length===1)await onAdd(items[0])
            else await onBulk(items)
            setText('')
            toast.success(items.length===1?'Keyword added':items.length+' keywords added')
        }catch(err){
            const detail=err.response?.data?.detail
            setError(typeof detail==='string'?detail:'Check for duplicates or terms over 255 characters.')
        }finally{setBusy(false)}
    }
    return <form onSubmit={submit} className="term-form">
        <label>Track new keywords
            <textarea rows="2" value={text} disabled={busy} required onChange={e=>{setError('');setText(e.target.value)}} placeholder="Enter keywords separated by commas or new lines"/>
        </label>
        <button type="submit" disabled={busy||!items.length||items.length>100}><Plus/>{busy?'Saving…':items.length>1?'Add '+items.length+' keywords':'Add keyword'}</button>
        {(error||items.length>100)&&<p role="alert">{error||'Add up to 100 terms at a time.'}</p>}
    </form>
}
