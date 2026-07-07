import { useEffect, useRef, useState } from 'react'
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MAP_CONFIG } from '../../utils/constants'
import { getPathBounds, fitBoundsWithPadding } from '../../utils/mapUtils'
import RouteLayer from './RouteLayer'
import NodeMarkers from './NodeMarkers'
import MapControls from './MapControls'

// Fix Leaflet default marker icon issue
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

function MapEventHandler({ onMapClick, onBoundsChange }) {
  const map = useMapEvents({
    click: (e) => {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng })
      }
    },
    moveend: () => {
      if (onBoundsChange) {
        const bounds = map.getBounds()
        onBoundsChange({
          north: bounds.getNorth(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          west: bounds.getWest(),
        })
      }
    },
  })
  return null
}

function FitBoundsToRoute({ coordinates }) {
  const map = useMap()

  useEffect(() => {
    if (coordinates && coordinates.length > 0) {
      const bounds = getPathBounds(coordinates)
      if (bounds) {
        fitBoundsWithPadding(map, bounds, 50)
      }
    }
  }, [coordinates, map])

  return null
}

function MapView({
  route = null,
  origin = null,
  destination = null,
  deliveryPoints = [],
  visitedNodes = [],
  currentNode = null,
  graphNodes = [],
  graphEdges = [],
  showGraph = false,
  onMapClick = null,
  onOriginSet = null,
  onDestinationSet = null,
  isSelectingOrigin = false,
  isSelectingDestination = false,
  onRouteFetched = null,
  className = '',
}) {
  const mapRef = useRef(null)
  const [clickMode, setClickMode] = useState(null)

  const handleMapClick = (coord) => {
    if (isSelectingOrigin && onOriginSet) {
      onOriginSet(coord)
    } else if (isSelectingDestination && onDestinationSet) {
      onDestinationSet(coord)
    } else if (onMapClick) {
      onMapClick(coord)
    }
  }

  return (
    <div className={`relative rounded-lg overflow-hidden ${className}`} style={{ minHeight: '400px', height: '100%' }}>
      <MapContainer
        ref={mapRef}
        center={MAP_CONFIG.center}
        zoom={MAP_CONFIG.zoom}
        minZoom={MAP_CONFIG.minZoom}
        maxZoom={MAP_CONFIG.maxZoom}
        style={{ height: '100%', width: '100%', minHeight: '400px' }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapEventHandler
          onMapClick={handleMapClick}
          onBoundsChange={() => {}}
        />

        {route && route.coordinates && (
          <>
            <FitBoundsToRoute coordinates={route.coordinates} />
            <RouteLayer
              coordinates={route.coordinates}
              visitedNodes={visitedNodes}
              algorithm={route.algorithm}
              actualOrigin={origin}
              actualDestination={destination}
              onRouteFetched={onRouteFetched}
            />
          </>
        )}

        <NodeMarkers
          origin={origin}
          destination={destination}
          deliveryPoints={deliveryPoints}
          visitedNodes={visitedNodes}
          currentNode={currentNode}
          pathNodes={route?.coordinates || []}
          graphNodes={showGraph ? graphNodes : []}
        />

        <MapControls
          isSelectingOrigin={isSelectingOrigin}
          isSelectingDestination={isSelectingDestination}
        />
      </MapContainer>

      {(isSelectingOrigin || isSelectingDestination) && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000]">
          <div className="bg-thonik-white px-6 py-3 border-4 border-thonik-black shadow-[8px_8px_0px_rgba(0,0,0,1)]">
            <p className="text-xl font-display uppercase text-thonik-black">
              CLICK MAP TO SET{' '}
              <span className={isSelectingOrigin ? 'bg-thonik-black text-thonik-white px-2' : 'bg-thonik-accent text-thonik-black px-2'}>
                {isSelectingOrigin ? 'ORIGIN' : 'DESTINATION'}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default MapView
