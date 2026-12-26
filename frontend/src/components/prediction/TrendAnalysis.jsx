const TrendAnalysis = ({ data }) => {
    return <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-semibold">Trend Analysis</h3>
        <p>Current average rank: {data.historical?.slice(-3).reduce((a, b) => a + b, 0) / 3 || 'N/A'}</p>
        <p>Predicted next rank: {data.forecast?.[0] || 'N/A'}</p>
    </div>
}
export default TrendAnalysis