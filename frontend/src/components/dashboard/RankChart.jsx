import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

const RankChart = ({ rankings }) => {
    const labels = rankings.map(r => r.rank_date)
    const data = rankings.map(r => r.rank)

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Ranking Position',
                data,
                borderColor: '#1a56db',
                backgroundColor: 'rgba(26,86,219,0.1)',
                fill: true,
                tension: 0.1,
            }
        ]
    }

    const options = {
        responsive: true,
        plugins: {
            legend: { position: 'top' },
            title: { display: true, text: 'Ranking Trend' }
        },
        scales: {
            y: { reverse: true, title: { display: true, text: 'Rank' } }
        }
    }

    return <div className="bg-white p-4 rounded-lg shadow"><Line data={chartData} options={options} /></div>
}

export default RankChart