import {useBusiness} from '../../hooks/useBusiness'
export default function BusinessPicker(){
    const {businesses,selectedBusiness,setSelectedBusiness,loading}=useBusiness()
    if(!businesses.length) return <p>{loading?'Loading businesses…':'Add a business to get started.'}</p>
    return <select aria-label="Business" className="border p-2 rounded max-w-full" value={selectedBusiness?.id || ''}
        onChange={e=>setSelectedBusiness(businesses.find(b=>b.id===Number(e.target.value)))}>
        {businesses.map(b=><option value={b.id} key={b.id}>{b.name}</option>)}
    </select>
}
