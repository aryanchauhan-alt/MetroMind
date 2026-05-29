import { MAP_CONFIG, KORAMANGALA_BOUNDS } from './constants'

export function isWithinBounds(lat, lng) {
  return (
    lat >= KORAMANGALA_BOUNDS.south &&
    lat <= KORAMANGALA_BOUNDS.north &&
    lng >= KORAMANGALA_BOUNDS.west &&
    lng <= KORAMANGALA_BOUNDS.east
  )
}

export function getBoundsCenter() {
  return [
    (KORAMANGALA_BOUNDS.north + KORAMANGALA_BOUNDS.south) / 2,
    (KORAMANGALA_BOUNDS.east + KORAMANGALA_BOUNDS.west) / 2,
  ]
}

export function getLeafletBounds() {
  return [
    [KORAMANGALA_BOUNDS.south, KORAMANGALA_BOUNDS.west],
    [KORAMANGALA_BOUNDS.north, KORAMANGALA_BOUNDS.east],
  ]
}

export function coordinatesToLatLng(coord) {
  if (Array.isArray(coord)) {
    return coord
  }
  return [coord.lat, coord.lng]
}

export function latLngToCoordinates(latLng) {
  if (Array.isArray(latLng)) {
    return { lat: latLng[0], lng: latLng[1] }
  }
  return { lat: latLng.lat, lng: latLng.lng }
}

export function pathToLatLngs(path) {
  return path.map((coord) => coordinatesToLatLng(coord))
}

export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const phi1 = (lat1 * Math.PI) / 180
  const phi2 = (lat2 * Math.PI) / 180
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180
  const deltaLambda = ((lng2 - lng1) * Math.PI) / 180

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

export function fitBoundsWithPadding(map, bounds, padding = 50) {
  if (map && bounds && bounds.length >= 2) {
    map.fitBounds(bounds, { padding: [padding, padding] })
  }
}

export function getPathBounds(coordinates) {
  if (!coordinates || coordinates.length === 0) return null

  let minLat = Infinity,
    maxLat = -Infinity
  let minLng = Infinity,
    maxLng = -Infinity

  coordinates.forEach((coord) => {
    const [lat, lng] = coordinatesToLatLng(coord)
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
    minLng = Math.min(minLng, lng)
    maxLng = Math.max(maxLng, lng)
  })

  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ]
}

export function createCustomIcon(color, size = 12) {
  return {
    className: 'custom-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border: 2px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  }
}

export function interpolateColor(color1, color2, factor) {
  const hex = (color) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color)
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null
  }

  const c1 = hex(color1)
  const c2 = hex(color2)

  if (!c1 || !c2) return color1

  const r = Math.round(c1.r + factor * (c2.r - c1.r))
  const g = Math.round(c1.g + factor * (c2.g - c1.g))
  const b = Math.round(c1.b + factor * (c2.b - c1.b))

  return `rgb(${r}, ${g}, ${b})`
}
