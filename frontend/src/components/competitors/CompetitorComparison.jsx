import ModalFrame from '../common/ModalFrame'
export default function CompetitorComparison({target,competitor,onClose}){
    return <ModalFrame title="Listing comparison" onClose={onClose}>
        <table className="w-full text-left">
            <thead><tr><th>Listing</th><th>Rating</th><th>Reviews</th></tr></thead>
            <tbody>{[target,competitor].map(b=><tr key={b.id}><td>{b.name}</td><td>{b.rating||'—'}</td><td>{b.total_reviews??'—'}</td></tr>)}</tbody>
        </table>
        <p className="mt-4">{competitor.name} is {competitor.distance_km} km away and ranked #{competitor.rank} in this search.</p>
    </ModalFrame>
}
