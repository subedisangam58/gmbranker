import { BusinessContext } from './contexts'
import { useAuth } from '../hooks/useAuth'
import { toast } from 'react-toastify'
// src/context/BusinessContext.jsx
import { useState, useEffect, useCallback } from 'react'
import { businessService } from '../services/businessService'


export const BusinessProvider = ({ children }) => {
    const [businesses, setBusinesses] = useState([])
    const { user } = useAuth()
    const key = 'business-' + user?.id
    const [id, setId] = useState(() => Number(localStorage.getItem(key)))
    const selectedBusiness = businesses.find(b => b.id === id) || businesses[0] || null
    const setSelectedBusiness = business => {
        setId(business?.id)
        localStorage.setItem(key, String(business?.id || ''))
    }
    const [loading, setLoading] = useState(false)

    const loadBusinesses = useCallback(async () => {
        setLoading(true)
        try {
            const data = await businessService.getBusinesses()
            setBusinesses(data)
        } catch {
            toast.error('Could not load businesses')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!user?.id) return
        const timer = setTimeout(loadBusinesses, 0)
        return () => clearTimeout(timer)
    }, [user?.id, loadBusinesses])

    const addBusiness = async (placeId) => {
        const newBiz = await businessService.addBusiness(placeId)
        setBusinesses(prev => [...prev, newBiz])
        return newBiz
    }

    const deleteBusiness = async (id) => {
        await businessService.deleteBusiness(id)
        setBusinesses(prev => prev.filter(b => b.id !== id))
    }

    return (
        <BusinessContext.Provider
            value={{
                businesses,
                selectedBusiness,
                setSelectedBusiness,
                loading,
                loadBusinesses,
                updateBusiness: async (id,data) => {
                    await businessService.updateBusiness(id,data)
                    await loadBusinesses()
                },
                addBusiness,
                deleteBusiness,
            }}
        >
            {children}
        </BusinessContext.Provider>
    )
}
