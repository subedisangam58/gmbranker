import {useEffect, useState} from 'react'
import {MapContainer, TileLayer, Marker, Popup, CircleMarker} from 'react-leaflet'
import L from 'leaflet'
import {api} from '../../services/api'

function defaultQuery(business) {
    if (/\bcollege\b/i.test(business.name)) return 'college'
    return business.categories?.map(label=>label.replaceAll('_',' '))
        .find(label=>!['point of interest','establishment','premise','business'].includes(label.toLowerCase())) || ''
}

function mapLink(place) {
    return 'https://www.google.com/maps/search/?' + new URLSearchParams({
        api:1, query:place.name, query_place_id:place.place_id
    })
}

export default function NearbyRankings({business}) {
    const [term,setTerm]=useState(()=>defaultQuery(business))
    const [query,setQuery]=useState(term)
    const [attempt,setAttempt]=useState(0)
    const [result,setResult]=useState(null)
    const [error,setError]=useState('')
    const {id,lat,lng}=business
    const located=lat!=null && lng!=null
    const pending=located && !!query && !result && !error

    useEffect(()=>{
        if(!located || !query) return
        const controller=new AbortController()
        const timer=setTimeout(async()=>{
            try {
                const {data}=await api.get('/rankings/nearby/'+id,{params:{query},signal:controller.signal})
                if(!controller.signal.aborted) setResult(data)
            } catch(err) {
                const message=err.response?.data?.detail
                if(!controller.signal.aborted) setError(typeof message==='string'?message:'Could not load nearby businesses. Try again.')
            }
        },200)
        return ()=>{clearTimeout(timer);controller.abort()}
    },[id,located,query,attempt])

    function search(event) {
        event.preventDefault()
        if(!term.trim() || pending) return
        setError('')
        setResult(null)
        setQuery(term.trim())
        setAttempt(n=>n+1)
    }

    return <section className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 space-y-4">
        <h2 className="text-lg font-bold">Nearby competitors · Top 20</h2>
        <p className="note">Current Maps results within 5 km of {business.name}. Positions reflect the search below, independent of saved scans. Results outside the radius leave gaps.</p>
        {!located ? <p>Refresh this business profile to load its location.</p> : <>
            <form className="flex flex-wrap items-end gap-2" onSubmit={search}>
                <label className="grow">Business category or keyword
                    <input className="block w-full" value={term} maxLength={150} placeholder="e.g. colleges in Lalitpur" required onChange={event=>setTerm(event.target.value)}/>
                </label>
                <button className="bg-blue-700 text-white rounded px-4 py-2" disabled={pending || !term.trim()}>{pending?'Searching…':error?'Retry':result && term.trim()===query?'Refresh results':'Search Maps'}</button>
            </form>
            <div role="status">
                {error || (result && (result.length ?
                    result.length+' listings for “'+query+'” · '+(result.some(p=>p.own)?'Your rank #'+result.find(p=>p.own).rank:'Your listing was not in these results')
                    :'No nearby matches for “'+query+'”. Try another category.'))}
            </div>
            {!!result?.length && <div className="grid lg:grid-cols-2 gap-4">
                <MapContainer key={query} bounds={[[lat,lng],...result.map(p=>[p.lat,p.lng])]} boundsOptions={{padding:[28,28],maxZoom:16}}
                    className="relative z-0 h-72 lg:h-96 rounded-lg" scrollWheelZoom={false}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/>
                    <CircleMarker center={[lat,lng]} radius={9} pathOptions={{color:'#c34725',fillOpacity:0.8}}><Popup>{business.name}</Popup></CircleMarker>
                    {result.map(place=><Marker key={place.place_id} position={[place.lat,place.lng]} title={'#'+place.rank+' '+place.name}
                        icon={L.divIcon({className:'grid-marker '+(place.own?'low':'mid'),html:String(Number(place.rank)),iconSize:[32,32]})}>
                        <Popup>#{place.rank} · {place.name}</Popup>
                    </Marker>)}
                </MapContainer>
                <ol className="max-h-96 overflow-auto divide-y divide-slate-400/25" aria-label="Local Maps results">
                    {result.map(place=><li key={place.place_id}>
                        <a href={mapLink(place)} target="_blank" rel="noopener noreferrer" className="flex gap-3 p-3 hover:bg-sky-500/10 focus-visible:outline-offset-[-2px]">
                            <strong>#{place.rank}</strong>
                            <div className="break-words">
                                <strong>{place.name}{place.own?' · Your business':''}</strong>
                                <p className="note">{place.address}</p>
                                <p className="note">{place.distance} km · {place.rating ? '★ '+place.rating+' ('+place.reviews+' reviews)' : 'No rating'}</p>
                            </div>
                        </a>
                    </li>)}
                </ol>
            </div>}
        </>}
    </section>
}
