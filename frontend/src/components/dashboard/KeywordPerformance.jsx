import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const KeywordPerformance = ({ keywords = [] }) => {
    // keywords: array of { text, average_rank, best_rank, worst_rank }
    const labels = keywords.map(k => k.text || '')
    const avgRanks = keywords.map(k => k.average_rank || 0)
    const bestRanks = keywords.map(k => k.best_rank || 0)

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Average Rank',
                data: avgRanks,
                backgroundColor: 'rgba(26, 86, 219, 0.6)',
                borderColor: '#1a56db',
                borderWidth: 1,
            },
            {
                label: 'Best Rank',
                data: bestRanks,
                backgroundColor: 'rgba(5, 150, 105, 0.6)',
                borderColor: '#059669',
                borderWidth: 1,
            },
        ],
    }

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
                labels: { boxWidth: 12 },
            },
            tooltip: {
                callbacks: {
                    label: (ctx) => {
                        const label = ctx.dataset.label || ''
                        const value = ctx.parsed.y
                        return `${label}: #${value.toFixed(1)}`
                    },
                },
            },
        },
        scales: {
            y: {
                reverse: true, // lower rank is better
                beginAtZero: true,
                title: {
                    display: true,
                    text: 'Rank Position',
                },
                ticks: {
                    callback: (value) => `#${value}`,
                },
            },
        },
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Keyword Performance</h3>
                    <p className="text-sm text-gray-500">Average and best rank per keyword</p>
                </div>
            </div>
            <div className="h-56">
                {keywords.length > 0 ? (
                    <Bar data={chartData} options={options} />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No keyword data</div>
                )}
            </div>
        </div>
    )
}

export default KeywordPerformance