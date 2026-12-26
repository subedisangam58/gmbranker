import { createContext, useContext } from 'react'

export const AuthContext = createContext()
export const BusinessContext = createContext()
export const RankingContext = createContext()
export const ThemeContext = createContext()
export const useTheme = () => useContext(ThemeContext)
