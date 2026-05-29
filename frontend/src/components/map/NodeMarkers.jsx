import { CircleMarker, Marker, Popup, Tooltip } from 'react-leaflet'
import { divIcon } from 'leaflet'
import { NODE_STYLES } from '../../utils/constants'
import { coordinatesToLatLng } from '../../utils/mapUtils'

function createIcon(type) {
  const config = {
    origin: { color: '#22c55e', size: 24, icon: '▶' },
    destination: { color: '#ef4444', size: 24, icon: '◼' },
    current: { color: '#e94560', size: 20, icon: '●' },
    delivery: { color: '#f59e0b', size: 24, icon: '◆' },
  }

  const { color, size, icon } = config[type] || config.current

  return divIcon({
    className: 'custom-div-icon',
    html: `
      <div style="
        display: flex;
        align-items: center;
        justify-content: center;
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4);
        font-size: ${size * 0.5}px;
        color: white;
      ">
        ${type === 'origin' ? '●' : type === 'destination' ? '◎' : type === 'delivery' ? '◆' : ''}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function NodeMarkers({
  origin = null,
  destination = null,
  deliveryPoints = [],
  visitedNodes = [],
  currentNode = null,
  pathNodes = [],
  graphNodes = [],
  showLabels = false,
}) {
  return (
    <>
      {/* Graph nodes (background) */}
      {graphNodes.map((node) => (
        <CircleMarker
          key={`graph-${node.id}`}
          center={[node.lat, node.lng]}
          radius={NODE_STYLES.default.radius}
          pathOptions={{
            fillColor: NODE_STYLES.default.fillColor,
            fillOpacity: NODE_STYLES.default.fillOpacity,
            color: NODE_STYLES.default.color,
            weight: NODE_STYLES.default.weight,
          }}
        >
          {showLabels && (
            <Tooltip direction="top" offset={[0, -5]} permanent={false}>
              Node {node.id}
            </Tooltip>
          )}
        </CircleMarker>
      ))}

      {/* Visited nodes */}
      {visitedNodes.map((coord, index) => {
        const pos = coordinatesToLatLng(coord)
        return (
          <CircleMarker
            key={`visited-${index}`}
            center={pos}
            radius={NODE_STYLES.visited.radius}
            pathOptions={{
              fillColor: NODE_STYLES.visited.fillColor,
              fillOpacity: NODE_STYLES.visited.fillOpacity * (0.3 + (index / visitedNodes.length) * 0.7),
              color: NODE_STYLES.visited.color,
              weight: NODE_STYLES.visited.weight,
            }}
          />
        )
      })}

      {/* Path nodes */}
      {pathNodes.map((coord, index) => {
        if (index === 0 || index === pathNodes.length - 1) return null
        const pos = coordinatesToLatLng(coord)
        return (
          <CircleMarker
            key={`path-${index}`}
            center={pos}
            radius={NODE_STYLES.path.radius}
            pathOptions={{
              fillColor: NODE_STYLES.path.fillColor,
              fillOpacity: NODE_STYLES.path.fillOpacity,
              color: NODE_STYLES.path.color,
              weight: NODE_STYLES.path.weight,
            }}
          />
        )
      })}

      {/* Current node (algorithm visualization) */}
      {currentNode && (
        <Marker
          position={coordinatesToLatLng(currentNode)}
          icon={createIcon('current')}
        >
          <Popup>
            <div className="text-sm">
              <strong>Current Node</strong>
              <br />
              Lat: {currentNode.lat?.toFixed(6)}
              <br />
              Lng: {currentNode.lng?.toFixed(6)}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Origin marker */}
      {origin && (
        <Marker
          position={coordinatesToLatLng(origin)}
          icon={createIcon('origin')}
        >
          <Popup>
            <div className="text-sm">
              <strong>Origin</strong>
              <br />
              Lat: {origin.lat?.toFixed(6)}
              <br />
              Lng: {origin.lng?.toFixed(6)}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Destination marker */}
      {destination && (
        <Marker
          position={coordinatesToLatLng(destination)}
          icon={createIcon('destination')}
        >
          <Popup>
            <div className="text-sm">
              <strong>Destination</strong>
              <br />
              Lat: {destination.lat?.toFixed(6)}
              <br />
              Lng: {destination.lng?.toFixed(6)}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Delivery points */}
      {deliveryPoints.map((coord, index) => (
        <Marker
          key={`delivery-${index}`}
          position={coordinatesToLatLng(coord)}
          icon={createIcon('delivery')}
        >
          <Popup>
            <div className="text-sm">
              <strong>Delivery Point {index + 1}</strong>
              <br />
              Lat: {coord.lat?.toFixed(6)}
              <br />
              Lng: {coord.lng?.toFixed(6)}
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  )
}

export default NodeMarkers
