export const getAuthToken = () => localStorage.getItem('token')
export const setAuthToken = (token) => localStorage.setItem('token', token)
export const removeAuthToken = () => localStorage.removeItem('token')
export const truncate = (str, len = 50) => str.length > len ? str.slice(0, len) + '...' : str