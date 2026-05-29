import { useMap } from 'react-leaflet'
import { ZoomIn, ZoomOut, Locate, Maximize2 } from 'lucide-react'
import { MAP_CONFIG, KORAMANGALA_BOUNDS } from '../../utils/constants'

function MapControls({ isSelectingOrigin, isSelectingDestination }) {
  const map = useMap()

  const handleZoomIn = () => {
    map.zoomIn()
  }

  const handleZoomOut = () => {
    map.zoomOut()
  }

  const handleResetView = () => {
    map.setView(MAP_CONFIG.center, MAP_CONFIG.zoom)
  }

  const handleFitBounds = () => {
    map.fitBounds([
      [KORAMANGALA_BOUNDS.south, KORAMANGALA_BOUNDS.west],
      [KORAMANGALA_BOUNDS.north, KORAMANGALA_BOUNDS.east],
    ])
  }

  const buttonClass = `
    w-8 h-8 flex items-center justify-center
    bg-metro-darker/90 backdrop-blur-sm
    text-white hover:bg-metro-accent
    transition-colors duration-200
    border border-gray-700
  `

  return (
    <div className="leaflet-top leaflet-right">
      <div className="leaflet-control leaflet-bar flex flex-col rounded-lg overflow-hidden m-3">
        <button
          onClick={handleZoomIn}
          className={`${buttonClass} rounded-t-lg border-b-0`}
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          className={`${buttonClass} border-b-0`}
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetView}
          className={`${buttonClass} border-b-0`}
          title="Reset view"
        >
          <Locate className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitBounds}
          className={`${buttonClass} rounded-b-lg`}
          title="Fit to bounds"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Selection mode indicator */}
      {(isSelectingOrigin || isSelectingDestination) && (
        <div className="leaflet-control m-3">
          <div
            className={`
              px-3 py-2 rounded-lg text-sm font-medium
              ${isSelectingOrigin ? 'bg-green-500/20 border border-green-500/50 text-green-400' : ''}
              ${isSelectingDestination ? 'bg-red-500/20 border border-red-500/50 text-red-400' : ''}
            `}
          >
            {isSelectingOrigin ? 'Select Origin' : 'Select Destination'}
          </div>
        </div>
      )}
    </div>
  )
}

export default MapControls
