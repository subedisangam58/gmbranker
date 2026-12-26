import { TrashIcon } from '@heroicons/react/24/outline'

const KeywordTable = ({ keywords, loading, onDelete, onEdit, onVolume }) => {
    if (loading) return <div>Loading keywords...</div>
    if (keywords.length === 0) return <p>No keywords added yet.</p>

    return (
        <div className="panel keyword-table overflow-x-auto">
            <table className="min-w-full">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Keyword</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {keywords.map(kw => (
                        <tr key={kw.id}>
                            <td className="px-6 py-4 ">{kw.text}</td>
                            <td className="px-6 py-4 ">{new Date(kw.created_at).toLocaleDateString()}</td>
                            <td className="px-6 py-4 ">
                                {onVolume && !kw.archived && <button className="mr-4" onClick={()=>onVolume(kw)}>Monthly searches · {kw.monthly_volume??'Set estimate'}</button>}
                                {onEdit && !kw.archived && <button className="mr-4 text-blue-700" onClick={()=>onEdit(kw)}>Edit</button>}
                                {kw.archived ? 'History only' : <button aria-label={'Delete '+kw.text} onClick={() => window.confirm('Delete this keyword and its history?') && onDelete(kw.id)} className="text-red-600 hover:text-red-800">
                                    <TrashIcon className="h-5 w-5" />
                                </button>}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default KeywordTable
