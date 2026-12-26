import { useContext } from 'react'
import { RankingContext } from '../context/contexts'

export const useRanking = () => useContext(RankingContext)
