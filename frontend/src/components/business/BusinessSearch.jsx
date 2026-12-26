import ModalFrame from '../common/ModalFrame'
import {MapPin} from 'lucide-react'
import { useState } from 'react'
import { businessService } from '../../services/businessService'
import Button from '../common/Button'
import { toast } from 'react-toastify'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'

const BusinessSearch = ({ onClose, onSuccess }) => {
    const [query, setQuery] = useState('')
    const [failure, setFailure] = useState('')
    const [searched, setSearched] = useState(false)
    const [results, setResults] = useState([])
    const [loading, setLoading] = useState(false)
    const [selected, setSelected] = useState(null)
    const [submitting, setSubmitting] = useState(false)
    const search = async () => {
        if (loading || query.trim().length < 2) return
        setLoading(true)
        setFailure('')
        setResults([])
        try {
            setResults(await businessService.searchBusinesses(query.trim()))
            setSearched(true)
        } catch (error) {
            const detail = error.response?.data?.detail
            setFailure(typeof detail === 'string' ? detail : 'Could not search. Check the backend connection.')
        } finally {
            setLoading(false)
        }
    }

    const handleSelect = (place) => {
        setLoading(false)
        setSelected(place)
        setQuery(place.name)
        setResults([])
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!selected) return search()
        if (submitting) return
        setFailure('')
        setSubmitting(true)
        try {
            await businessService.addBusiness(selected.place_id)
            toast.success(`Business "${selected.name}" added successfully!`)
            if (onSuccess) onSuccess()
            onClose()
        } catch (err) {
            const detail = err.response?.data?.detail
            setFailure(typeof detail === 'string' ? detail : 'Could not confirm the save. Refresh Businesses before retrying.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <ModalFrame title="Add a business" onClose={onClose}>
                <form onSubmit={handleSubmit}>
                    <label htmlFor="lookup" className="block mb-2 font-medium">Business name and city</label>
                    <div className="relative">
                        <input
                            type="text" id="lookup"
                            disabled={loading || submitting}
                            placeholder="Business name and city"
                            value={query}
                            onChange={(e) => {setFailure('');setResults([]);setSelected(null);setSearched(false);setQuery(e.target.value)}}
                            className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
                            autoFocus
                        />
                        <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    </div>

                    {loading && <div className="mt-2 text-sm text-gray-500">Searching...</div>}

                    {results.length > 0 && (
                        <ul className="mt-2 max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                            {results.map((place) => (
                                <li key={place.place_id}><button type="button"
                                    onClick={() => handleSelect(place)}
                                    className="bare w-full text-left p-3"
                                >
                                    <span className="flex gap-2"><MapPin/>{place.name}</span>
                                    <div className="text-sm text-gray-500">{place.address}</div>
                                    <div className="text-xs text-gray-400">
                                        Rating {place.rating || 'N/A'} · {place.total_reviews || 0} reviews
                                    </div>
                                </button></li>
                            ))}
                        </ul>
                    )}

                    {failure && <div role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-900">
                        <p>{failure}</p>
                        {!selected && <button type="button" className="mt-2 font-semibold underline" onClick={search}>Retry search</button>}
                    </div>}

                    {searched && !failure && !selected && query.trim().length >= 2 && !loading && results.length === 0 && (
                        <p className="mt-2 text-sm text-gray-500">No businesses found. Try a different search.</p>
                    )}

                    {selected && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-700 dark:text-gray-300">
                                Selected: <span className="font-semibold">{selected.name}</span>
                            </p>
                        </div>
                    )}

                    <div className="flex justify-end space-x-2 mt-4">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            loading={submitting || loading}
                            disabled={!selected && query.trim().length < 2}
                        >
                            {selected ? 'Add Business' : 'Search'}
                        </Button>
                    </div>
                </form>
        </ModalFrame>
    )
}

export default BusinessSearch
