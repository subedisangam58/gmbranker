const ReportCard = ({ report, children }) => {
    return (
        <div className="border p-4 rounded-lg shadow">
            <h3 className="font-semibold">{report.title}</h3>
            <p className="text-sm text-gray-500">Generated: {new Date(report.created_at).toLocaleString()}</p>
            <p className="text-sm">Type: {report.report_type}</p>
            {children}
        </div>
    )
}
export default ReportCard
