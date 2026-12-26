// src/config/env.js

/**
 * Application environment configuration.
 * All variables must start with VITE_ to be exposed in Vite.
 */
export const env = {
    // API base URL (without trailing slash)
    API_URL: import.meta.env.VITE_API_URL || 'http://localhost:8000',

    // Google Maps API key (for maps and places)
    GOOGLE_MAPS_API_KEY: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',

    // Google Places API key (if separate from Maps)
    GOOGLE_PLACES_API_KEY: import.meta.env.VITE_GOOGLE_PLACES_API_KEY || '',

    // Environment mode (development, production, test)
    NODE_ENV: import.meta.env.MODE || 'development',

    // Is the app running in development?
    isDev: import.meta.env.DEV,

    // Is the app running in production?
    isProd: import.meta.env.PROD,

    // App name (from package.json or fallback)
    APP_NAME: import.meta.env.VITE_APP_NAME || 'GBR Tracker',

    // Default language
    DEFAULT_LANG: import.meta.env.VITE_DEFAULT_LANG || 'en',

    // Enable/disable features (feature flags)
    FEATURES: {
        heatmap: import.meta.env.VITE_FEATURE_HEATMAP !== 'false',
        competitorAnalysis: import.meta.env.VITE_FEATURE_COMPETITOR !== 'false',
        predictions: import.meta.env.VITE_FEATURE_PREDICTIONS !== 'false',
        reports: import.meta.env.VITE_FEATURE_REPORTS !== 'false',
    },

    // Sentry DSN (error tracking)
    SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN || '',

    // Google Analytics tracking ID
    GA_TRACKING_ID: import.meta.env.VITE_GA_TRACKING_ID || '',
}

// Validate critical configuration
if (!env.API_URL) {
    console.warn('VITE_API_URL is not defined – using fallback.')
}

if (!env.GOOGLE_MAPS_API_KEY && env.isProd) {
    console.warn('VITE_GOOGLE_MAPS_API_KEY is not set in production – maps may not work.')
}

export default env