import { RankingContext } from './contexts'
import {useState, useCallback, useRef, useEffect} from 'react'
import {rankingService} from '../services/rankingService'
import {toast} from 'react-toastify'


export function RankingProvider({children}) {
    const [rankings, setRankings] = useState([])
    const [loading, setLoading] = useState(false)
    const request = useRef()
    useEffect(()=>()=>request.current?.abort(),[])
    const loadRankings = useCallback(async (id, keywordId, start, end) => {
        request.current?.abort()
        const controller = new AbortController()
        request.current = controller
        setLoading(true)
        setRankings([])
        try {
            const rows = await rankingService.getRankings(id, keywordId, start, end, controller.signal)
            if (!controller.signal.aborted) setRankings(rows)
        } catch {
            if (!controller.signal.aborted) toast.error('Could not load rankings')
        } finally {
            if (!controller.signal.aborted) setLoading(false)
        }
    }, [])
    return <RankingContext.Provider value={{rankings,loadRankings,loading}}>{children}</RankingContext.Provider>
}
