// src/hooks/useDebounce.js
import { useState, useEffect } from 'react'

/**
 * Debounce a value to limit how often it updates.
 * Useful for search inputs, resize events, etc.
 *
 * @param {any} value - The value to debounce.
 * @param {number} delay - Delay in milliseconds (default: 500).
 * @returns {any} The debounced value.
 */
export const useDebounce = (value, delay = 500) => {
    const [debounced, setDebounced] = useState(value)

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebounced(value)
        }, delay)

        return () => clearTimeout(timer)
    }, [value, delay])

    return debounced
}