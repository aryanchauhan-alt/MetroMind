import { Polyline, CircleMarker } from 'react-leaflet'
import { ALGORITHM_COLORS, PATH_STYLES } from '../../utils/constants'
import { coordinatesToLatLng } from '../../utils/mapUtils'
import { useState, useEffect } from 'react'

function RouteLayer({
  coordinates = [],
  visitedNodes = [],
  algorithm = 'dijkstra',
  showVisited = true,
  animated = true,
  actualOrigin = null,
  actualDestination = null,
  onRouteFetched = null,
}) {
  const [osrmPath, setOsrmPath] = useState(null)
  
  useEffect(() => {
    if (!coordinates || coordinates.length === 0) {
      setOsrmPath(null)
      return
    }

    // Build waypoints
    const waypoints = []
    const isPathfinding = algorithm === 'astar' || algorithm === 'dijkstra'

    if (isPathfinding && actualOrigin && actualDestination) {
      // Route directly from click to click for a visually perfect road path
      waypoints.push([actualOrigin.lng, actualOrigin.lat])
      waypoints.push([actualDestination.lng, actualDestination.lat])
    } else {
      // For TSP, visit the ordered delivery points
      coordinates.forEach(coord => {
        waypoints.push([coord.lng, coord.lat])
      })
    }
    
    if (waypoints.length < 2) return
    
    // OSRM format: lng,lat;lng,lat
    const coordsStr = waypoints.map(wp => wp.join(',')).join(';')
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          const route = data.routes[0]
          // OSRM returns [lng, lat], Leaflet wants [lat, lng]
          const latLngs = route.geometry.coordinates.map(c => [c[1], c[0]])
          setOsrmPath(latLngs)
          if (onRouteFetched) onRouteFetched({ distance: route.distance })
        } else {
          setOsrmPath(null)
        }
      })
      .catch(err => {
        console.error('OSRM fetch error:', err)
        setOsrmPath(null)
      })
  }, [coordinates, actualOrigin, actualDestination])

  if (!coordinates || coordinates.length === 0) {
    return null
  }

  const routeColor = ALGORITHM_COLORS[algorithm] || ALGORITHM_COLORS.dijkstra
  const pathLatLngs = osrmPath || coordinates.map((coord) => coordinatesToLatLng(coord))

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
        className={animated && !osrmPath ? 'path-animated' : ''}
      />

      {/* Route direction indicators */}
      {pathLatLngs.length > 2 && (
        <>
          {pathLatLngs
            .filter((_, i) => i > 0 && i < pathLatLngs.length - 1 && i % (osrmPath ? 20 : 5) === 0)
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
