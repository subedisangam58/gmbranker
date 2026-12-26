export default function RecommendationCard({data}) {
    const change=data.forecast.at(-1)-data.historical.at(-1)
    return <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-semibold">Projected position on {data.future_dates.at(-1)} · {data.forecast.at(-1)}</h3>
        <p>{Math.abs(change)<1 ? 'Position looks stable. Check coverage for gaps outside the center.'
            :change>0?'Position is projected to worsen. Compare nearby competitors and review low-visibility points.'
            :'Position is projected to improve. Repeat the scan with the same grid to verify the change.'}</p>
    </div>
}
