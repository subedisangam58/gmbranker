import { useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { formatDate } from '../../utils/formatDate'

function markerIcon(rank) {
    const tier = rank == null ? '' : rank <= 3 ? 'high' : rank <= 10 ? 'mid' : 'low'
    return L.divIcon({
        className: 'grid-marker ' + tier,
        html: rank == null ? '–' : String(Number(rank)),
        iconSize: [32, 32], popupAnchor: [0, -16],
    })
}

const GeoGrid = ({ rankings, centerLat, centerLng, zoom = 12 }) => {

    const mapCenter = useMemo(() => {
        if (centerLat !== undefined && centerLng !== undefined) {
            return [centerLat, centerLng]
        }
        if (rankings.length > 0) {
            const first = rankings[0]
            return [first.lat, first.lng]
        }
        return [0, 0] // fallback
    }, [rankings, centerLat, centerLng])

    // Group rankings by lat/lng to avoid overlapping markers
    const uniquePoints = useMemo(() => {
        const acc = {}
        rankings.forEach((r) => {
            const key = `${r.lat.toFixed(4)},${r.lng.toFixed(4)}`
            if (!acc[key]) acc[key] = { ...r, count: 0 }
            acc[key].count += 1
        })
        return Object.values(acc)
    }, [rankings])

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <h3 className="text-lg font-semibold mb-2">Geo-grid ranking map</h3>
            <div className="h-80 relative z-0 w-full rounded-lg overflow-hidden">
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
                    {uniquePoints.map((p, idx) => (
                        <Marker icon={markerIcon(p.rank)} title={p.rank == null ? 'Unranked' : 'Rank ' + p.rank} key={idx} position={[p.lat, p.lng]}>
                            <Popup>
                                <div className="text-sm">
                                    <p className="font-semibold">Rank: {p.rank==null?'Unranked':'#'+p.rank}</p>
                                    <p>Keyword ID: {p.keyword_id}</p>
                                    <p>Date: {formatDate(p.rank_date)}</p>
                                    {p.count > 1 && <p className="text-xs text-gray-500">Multiple entries at this location</p>}
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>
            </div>
        </div>
    )
}

export default GeoGrid
