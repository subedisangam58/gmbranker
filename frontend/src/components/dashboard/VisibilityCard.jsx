import { Line } from 'react-chartjs-2'
import { format } from 'date-fns'

const VisibilityCard = ({ trend = [] }) => {
    // trend is an array of { date: string, visibility: number }
    const chartData = {
        labels: trend.map(item => format(new Date(item.date), 'MMM dd')),
        datasets: [
            {
                label: 'Visibility Score',
                data: trend.map(item => (item.visibility * 100).toFixed(1)),
                borderColor: '#7c3aed', // purple
                backgroundColor: 'rgba(124, 58, 237, 0.1)',
                fill: true,
                tension: 0.2,
            },
        ],
    }

    const options = {
        responsive: true,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (ctx) => `${ctx.parsed.y}%`,
                },
            },
        },
        scales: {
            y: {
                min: 0,
                max: 100,
                ticks: {
                    callback: (value) => `${value}%`,
                },
                title: {
                    display: true,
                    text: 'Visibility (%)',
                },
            },
        },
    }

    const latestVisibility = trend.length > 0 ? (trend[trend.length - 1].visibility * 100).toFixed(1) : 'N/A'
    const averageVisibility = trend.length > 0
        ? (trend.reduce((acc, curr) => acc + curr.visibility, 0) / trend.length * 100).toFixed(1)
        : 'N/A'

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Visibility Score</h3>
                    <p className="text-sm text-gray-500">Average visibility across all keywords</p>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{latestVisibility}%</p>
                    <p className="text-xs text-gray-500">Avg: {averageVisibility}%</p>
                </div>
            </div>
            <div className="h-48">
                {trend.length > 0 ? (
                    <Line data={chartData} options={options} />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No data available</div>
                )}
            </div>
        </div>
    )
}

export default VisibilityCard