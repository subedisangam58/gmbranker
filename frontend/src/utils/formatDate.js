import { format, formatDistanceToNow } from 'date-fns'

export const formatDate = (date) => format(new Date(date), 'MMM dd, yyyy')
export const formatDateTime = (date) => format(new Date(date), 'MMM dd, yyyy HH:mm')
export const timeAgo = (date) => formatDistanceToNow(new Date(date), { addSuffix: true })