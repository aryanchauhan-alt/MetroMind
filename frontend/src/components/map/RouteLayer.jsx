import { Polyline, CircleMarker } from 'react-leaflet'
import { ALGORITHM_COLORS, PATH_STYLES } from '../../utils/constants'
import { coordinatesToLatLng } from '../../utils/mapUtils'

function RouteLayer({
  coordinates = [],
  visitedNodes = [],
  algorithm = 'dijkstra',
  showVisited = true,
  animated = true,
}) {
  if (!coordinates || coordinates.length === 0) {
    return null
  }

  const routeColor = ALGORITHM_COLORS[algorithm] || ALGORITHM_COLORS.dijkstra
  const pathLatLngs = coordinates.map((coord) => coordinatesToLatLng(coord))

  return (
    <>
      {/* Visited path visualization (ghost trail) */}
      {showVisited && visitedNodes.length > 0 && (
        <Polyline
          positions={visitedNodes.map((coord) => coordinatesToLatLng(coord))}
          pathOptions={{
            ...PATH_STYLES.visited,
            color: routeColor,
          }}
        />
      )}

      {/* Main route path with glow effect */}
      <Polyline
        positions={pathLatLngs}
        pathOptions={{
          color: routeColor,
          weight: 8,
          opacity: 0.3,
          lineCap: 'round',
          lineJoin: 'round',
        }}
      />

      {/* Main route path */}
      <Polyline
        positions={pathLatLngs}
        pathOptions={{
          color: routeColor,
          weight: 4,
          opacity: 0.9,
          lineCap: 'round',
          lineJoin: 'round',
        }}
        className={animated ? 'path-animated' : ''}
      />

      {/* Route direction indicators */}
      {pathLatLngs.length > 2 && (
        <>
          {pathLatLngs
            .filter((_, i) => i > 0 && i < pathLatLngs.length - 1 && i % 5 === 0)
            .map((pos, i) => (
              <CircleMarker
                key={`dir-${i}`}
                center={pos}
                radius={3}
                pathOptions={{
                  fillColor: routeColor,
                  fillOpacity: 0.8,
                  color: 'white',
                  weight: 1,
                }}
              />
            ))}
        </>
      )}
    </>
  )
}

export default RouteLayer
