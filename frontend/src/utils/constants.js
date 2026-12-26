// ------------------------------------------------------------
// API Endpoints (relative to base URL from .env)
// ------------------------------------------------------------
export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        LOGOUT: '/auth/logout',
        FORGOT_PASSWORD: '/auth/forgot-password',
        RESET_PASSWORD: '/auth/reset-password',
        ME: '/auth/me',
    },
    BUSINESS: {
        LIST: '/businesses',
        DETAIL: (id) => `/businesses/${id}`,
        ADD: '/businesses',
        UPDATE: (id) => `/businesses/${id}`,
        DELETE: (id) => `/businesses/${id}`,
    },
    KEYWORD: {
        LIST: (businessId) => `/keywords/business/${businessId}`,
        ADD: (businessId) => `/keywords?business_id=${businessId}`,
        DELETE: (id) => `/keywords/${id}`,
        CLUSTERS: (businessId) => `/keywords/clusters?business_id=${businessId}`,
    },
    RANKING: {
        LIST: (businessId) => `/rankings/business/${businessId}`,
        DETAILS: (businessId, keywordId) =>
            `/rankings/business/${businessId}?keyword_id=${keywordId}`,
    },
    COMPETITOR: {
        LIST: (businessId, k = 5) => `/competitors/${businessId}?k=${k}`,
    },
    REPORT: {
        LIST: '/reports',
        GENERATE: '/reports',
        DETAIL: (id) => `/reports/${id}`,
    },
    PREDICTION: {
        GET: (businessId, keywordId, steps = 7) =>
            `/predictions/business/${businessId}/keyword/${keywordId}?steps=${steps}`,
    },
    DASHBOARD: {
        SUMMARY: '/dashboard/summary',
        ACTIVITIES: '/dashboard/activities',
    },
}

// ------------------------------------------------------------
// Local Storage Keys
// ------------------------------------------------------------
export const STORAGE_KEYS = {
    AUTH_TOKEN: 'token',
    USER: 'user',
    THEME: 'theme',
    SELECTED_BUSINESS: 'selectedBusinessId',
}

// ------------------------------------------------------------
// Ranking & Visibility Thresholds
// ------------------------------------------------------------
export const RANKING = {
    MAX_POSITION: 50,
    GOOD_RANK: 3, // positions 1-3 are "excellent"
    AVERAGE_RANK: 10, // positions 4-10 are "good"
    POOR_RANK: 20, // positions 11-20 are "fair"
    // Visibility score ranges (0-1)
    VISIBILITY: {
        EXCELLENT: 0.8,
        GOOD: 0.5,
        FAIR: 0.3,
        POOR: 0.1,
    },
}

// ------------------------------------------------------------
// Geo‑Grid Defaults (for rank scanning)
// ------------------------------------------------------------
export const GEO_GRID = {
    DEFAULT_RADIUS_KM: 5,
    DEFAULT_STEP_KM: 1,
    MAX_RADIUS_KM: 20,
    MIN_STEP_KM: 0.5,
}

// ------------------------------------------------------------
// Pagination
// ------------------------------------------------------------
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    LIMIT_OPTIONS: [10, 20, 50, 100],
}

// ------------------------------------------------------------
// Chart Colors (consistent across the app)
// ------------------------------------------------------------
export const CHART_COLORS = {
    PRIMARY: '#1a56db',
    SECONDARY: '#7c3aed',
    SUCCESS: '#059669',
    DANGER: '#dc2626',
    WARNING: '#d97706',
    INFO: '#3b82f6',
    GRAY: '#6b7280',
    // Palettes
    PALETTE: [
        '#1a56db',
        '#7c3aed',
        '#059669',
        '#dc2626',
        '#d97706',
        '#3b82f6',
        '#8b5cf6',
        '#10b981',
        '#ef4444',
        '#f59e0b',
    ],
}

// ------------------------------------------------------------
// Regular Expressions (for validation)
// ------------------------------------------------------------
export const REGEX = {
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/,
    URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/,
    PLACE_ID: /^[a-zA-Z0-9_-]{20,}$/, // Google Place IDs are ~27 chars
}

// ------------------------------------------------------------
// Toast Notification Defaults
// ------------------------------------------------------------
export const TOAST = {
    DURATION: 5000,
    POSITION: 'top-right',
}

// ------------------------------------------------------------
// File Export Formats
// ------------------------------------------------------------
export const EXPORT_FORMATS = {
    PDF: 'pdf',
    EXCEL: 'xlsx',
    CSV: 'csv',
}

// ------------------------------------------------------------
// Error Messages (user‑friendly)
// ------------------------------------------------------------
export const ERROR_MESSAGES = {
    NETWORK: 'Network error. Please check your internet connection.',
    UNAUTHORIZED: 'You are not authorized. Please log in again.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    NOT_FOUND: 'The requested resource was not found.',
    SERVER_ERROR: 'Something went wrong on our side. Please try again later.',
    VALIDATION: 'Please fill in all required fields correctly.',
    DUPLICATE: 'This item already exists.',
    GENERIC: 'An unexpected error occurred. Please try again.',
}

// ------------------------------------------------------------
// Page Titles (for SEO / browser tab)
// ------------------------------------------------------------
export const PAGE_TITLES = {
    DASHBOARD: 'Dashboard',
    BUSINESS: 'Businesses',
    KEYWORDS: 'Keywords',
    RANKING: 'Ranking',
    COMPETITORS: 'Competitors',
    REPORTS: 'Reports',
    PREDICTIONS: 'Predictions',
    SETTINGS: 'Settings',
    PROFILE: 'Profile',
    LOGIN: 'Sign In',
    REGISTER: 'Sign Up',
    FORGOT_PASSWORD: 'Reset Password',
}

// ------------------------------------------------------------
// Default Dates / Time
// ------------------------------------------------------------
export const DATE_FORMATS = {
    DISPLAY: 'MMM dd, yyyy',
    DISPLAY_WITH_TIME: 'MMM dd, yyyy HH:mm',
    API: 'yyyy-MM-dd',
    SHORT: 'MM/dd/yyyy',
}

// ------------------------------------------------------------
// Miscellaneous
// ------------------------------------------------------------
export const APP_NAME = 'GBR Tracker'
export const DEFAULT_LANGUAGE = 'en'
export const SUPPORTED_LANGUAGES = ['en']

// ------------------------------------------------------------
// Default Exports (convenience)
// ------------------------------------------------------------
export default {
    API_ENDPOINTS,
    STORAGE_KEYS,
    RANKING,
    GEO_GRID,
    PAGINATION,
    CHART_COLORS,
    REGEX,
    TOAST,
    EXPORT_FORMATS,
    ERROR_MESSAGES,
    PAGE_TITLES,
    DATE_FORMATS,
    APP_NAME,
    DEFAULT_LANGUAGE,
}