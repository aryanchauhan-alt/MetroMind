export function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)} m`
  }
  return `${(meters / 1000).toFixed(2)} km`
}

export function formatDuration(seconds) {
  if (seconds < 60) {
    return `${Math.round(seconds)} sec`
  }
  const minutes = seconds / 60
  if (minutes < 60) {
    return `${minutes.toFixed(1)} min`
  }
  const hours = minutes / 60
  return `${hours.toFixed(1)} hr`
}

export function formatExecutionTime(ms) {
  if (ms < 1) {
    return `${(ms * 1000).toFixed(0)} μs`
  }
  if (ms < 1000) {
    return `${ms.toFixed(2)} ms`
  }
  return `${(ms / 1000).toFixed(2)} s`
}

export function formatNumber(num) {
  return num.toLocaleString()
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

export function lerp(start, end, t) {
  return start + (end - start) * t
}

export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export function throttle(func, limit) {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

export function getRandomColor() {
  const colors = [
    '#0ea5e9', '#22c55e', '#f97316', '#a855f7',
    '#ec4899', '#eab308', '#06b6d4', '#e94560',
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

export function coordinatesToLatLng(coordinate) {
  return [coordinate.lat, coordinate.lng]
}

export function latLngToCoordinates(latLng) {
  if (Array.isArray(latLng)) {
    return { lat: latLng[0], lng: latLng[1] }
  }
  return { lat: latLng.lat, lng: latLng.lng }
}

export function calculateBearing(lat1, lng1, lat2, lng2) {
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const y = Math.sin(dLng) * Math.cos((lat2 * Math.PI) / 180)
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(dLng)
  const bearing = (Math.atan2(y, x) * 180) / Math.PI
  return (bearing + 360) % 360
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function generateClientId() {
  return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}
