import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const CompetitorChart = ({ competitors = [] }) => {
    // competitors: array of { name, rating, total_reviews, rank }
    const labels = competitors.map(c => c.name || 'Unknown')
    const ratings = competitors.map(c => c.rating || 0)
    const reviews = competitors.map(c => c.total_reviews || 0)

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Rating',
                data: ratings,
                backgroundColor: 'rgba(26, 86, 219, 0.6)',
                borderColor: '#1a56db',
                borderWidth: 1,
                order: 1,
            },
            {
                label: 'Reviews (÷10)',
                data: reviews.map(r => r / 10),
                backgroundColor: 'rgba(124, 58, 237, 0.6)',
                borderColor: '#7c3aed',
                borderWidth: 1,
                order: 2,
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
                        if (label.includes('Reviews')) return `${label}: ${Math.round(value * 10)}`
                        return `${label}: ${value.toFixed(1)}`
                    },
                },
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                title: {
                    display: true,
                    text: 'Value',
                },
            },
        },
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Competitor Comparison</h3>
                    <p className="text-sm text-gray-500">Average rating & review volume</p>
                </div>
            </div>
            <div className="h-56">
                {competitors.length > 0 ? (
                    <Bar data={chartData} options={options} />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No competitor data</div>
                )}
            </div>
        </div>
    )
}

export default CompetitorChart