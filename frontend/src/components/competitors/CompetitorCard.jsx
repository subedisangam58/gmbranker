import {ArrowUpRight} from 'lucide-react'

export default function CompetitorCard({competitor:c,onClick}){
    return <button className="rival" onClick={onClick}>
        <span>{c.similarity}% similar · #{c.rank}<ArrowUpRight/></span>
        <strong>{c.name}</strong>
        <small>{c.rating||'No rating'} · {c.total_reviews} reviews · {c.distance_km} km</small>
    </button>
}
