// src/config/mapConfig.js

import env from './env'

/**
 * Default map center (San Francisco as fallback)
 */
export const DEFAULT_MAP_CENTER = [37.7749, -122.4194]

/**
 * Default zoom levels
 */
export const DEFAULT_ZOOM = 12
export const MIN_ZOOM = 8
export const MAX_ZOOM = 18

/**
 * Tile layer configuration for Leaflet
 * Uses OpenStreetMap by default, but you can use Mapbox or others.
 */
export const TILE_LAYER = {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: MAX_ZOOM,
    minZoom: MIN_ZOOM,
}

/**
 * Mapbox tile layer (optional, requires API key)
 * Enable by setting VITE_MAPBOX_ACCESS_TOKEN in .env
 */
export const MAPBOX_LAYER = {
    url: `https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=${env.VITE_MAPBOX_ACCESS_TOKEN || ''}`,
    attribution:
        '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a>',
    maxZoom: MAX_ZOOM,
    minZoom: MIN_ZOOM,
}

/**
 * Use Mapbox if access token is provided, otherwise use OpenStreetMap
 */
export const ACTIVE_TILE_LAYER = env.VITE_MAPBOX_ACCESS_TOKEN
    ? MAPBOX_LAYER
    : TILE_LAYER

/**
 * Heatmap configuration
 */
export const HEATMAP_CONFIG = {
    radius: 25,
    blur: 15,
    maxZoom: MAX_ZOOM,
    minOpacity: 0.2,
    gradient: {
        0.4: '#1a56db', // blue
        0.6: '#7c3aed', // purple
        0.8: '#d97706', // orange
        1.0: '#dc2626', // red
    },
}

/**
 * Geocoding (if you use a geocoding service)
 */
export const GEOCODING = {
    // Nominatim (free, but rate‑limited)
    NOMINATIM_URL: 'https://nominatim.openstreetmap.org/search',
    // Google Geocoding (requires API key)
    GOOGLE_URL: `https://maps.googleapis.com/maps/api/geocode/json?key=${env.GOOGLE_MAPS_API_KEY}`,
}

/**
 * Helper: get tile layer config
 */
export const getTileLayer = () => ACTIVE_TILE_LAYER

/**
 * Helper: get default view for a given lat/lng
 */
export const getDefaultView = (lat, lng, zoom = DEFAULT_ZOOM) => ({
    center: [lat, lng],
    zoom,
})

/**
 * Helper: validate coordinates
 */
export const isValidCoordinate = (lat, lng) => {
    return (
        typeof lat === 'number' &&
        typeof lng === 'number' &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
    )
}

export default {
    DEFAULT_MAP_CENTER,
    DEFAULT_ZOOM,
    MIN_ZOOM,
    MAX_ZOOM,
    TILE_LAYER,
    MAPBOX_LAYER,
    ACTIVE_TILE_LAYER,
    HEATMAP_CONFIG,
    GEOCODING,
    getTileLayer,
    getDefaultView,
    isValidCoordinate,
}