import { formatDistanceToNow } from 'date-fns'

const RecentActivity = ({ activities = [] }) => {
    // activities: array of { type: string, description: string, created_at: string }
    const getIcon = (type) => {
        const icons = {
            rank_change: '📈',
            keyword_added: '🔑',
            business_added: '🏢',
            report_generated: '📄',
        }
        return icons[type] || '📌'
    }

    const getColor = (type) => {
        const colors = {
            rank_change: 'text-blue-600 bg-blue-50',
            keyword_added: 'text-green-600 bg-green-50',
            business_added: 'text-purple-600 bg-purple-50',
            report_generated: 'text-orange-600 bg-orange-50',
        }
        return colors[type] || 'text-gray-600 bg-gray-50'
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h3>
                    <p className="text-sm text-gray-500">Latest actions and updates</p>
                </div>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto">
                {activities.length > 0 ? (
                    activities.slice(0, 5).map((activity, index) => (
                        <div
                            key={index}
                            className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                            <span className={`text-xl p-1.5 rounded-full ${getColor(activity.type)}`}>
                                {getIcon(activity.type)}
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                    {activity.description}
                                </p>
                                <p className="text-xs text-gray-500">
                                    {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                                </p>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex items-center justify-center h-24 text-gray-400">No recent activity</div>
                )}
            </div>
        </div>
    )
}

export default RecentActivity