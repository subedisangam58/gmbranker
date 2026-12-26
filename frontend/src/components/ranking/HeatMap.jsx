import { useMemo, useRef, useEffect } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import 'leaflet.heat'

const HeatmapLayer = ({ points }) => {
    const map = useMap()
    const layerRef = useRef(null)

    useEffect(() => {
        if (!map || !points || points.length === 0) return

        if (layerRef.current) {
            map.removeLayer(layerRef.current)
        }

        const heatLayer = L.heatLayer(points, {
            radius: 20,
            blur: 15,
            maxZoom: 17,
            gradient: {
                0.4: '#1a56db',
                0.6: '#7c3aed',
                0.8: '#d97706',
                1.0: '#dc2626',
            },
        })

        heatLayer.addTo(map)
        layerRef.current = heatLayer

        return () => {
            if (layerRef.current) {
                map.removeLayer(layerRef.current)
            }
        }
    }, [map, points])

    return null
}

const HeatMap = ({ rankings, centerLat, centerLng, zoom = 12 }) => {
    const mapCenter = useMemo(() => {
        if (centerLat !== undefined && centerLng !== undefined) {
            return [centerLat, centerLng]
        }
        if (rankings.length > 0) {
            const first = rankings[0]
            return [first.lat, first.lng]
        }
        return [0, 0]
    }, [rankings, centerLat, centerLng])

    const heatmapData = useMemo(() => {
        return rankings.filter(r=>r.rank!=null).map(r => [
            r.lat,
            r.lng,
            r.visibility_score ?? 0
        ])
    }, [rankings])

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 h-96">
            <h3 className="text-lg font-semibold mb-2">Ranking Heatmap</h3>
            <div className="h-full w-full rounded-lg overflow-hidden">
                <MapContainer
                    center={mapCenter}
                    zoom={zoom}
                    style={{ height: '100%', width: '100%' }}
                    scrollWheelZoom={false}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    {heatmapData.length > 0 && <HeatmapLayer points={heatmapData} />}
                </MapContainer>
            </div>
        </div>
    )
}

export default HeatMap
