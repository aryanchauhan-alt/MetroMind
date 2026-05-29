import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ALGORITHM_COLORS, ALGORITHM_NAMES } from '../../utils/constants'

function PerformanceChart({
  data = [],
  metric = 'execution_time_ms',
  title = 'Performance',
  height = 200,
}) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return []

    const maxValue = Math.max(...data.map((d) => d[metric] || 0))
    return data.map((d) => ({
      ...d,
      percentage: maxValue > 0 ? ((d[metric] || 0) / maxValue) * 100 : 0,
      value: d[metric] || 0,
    }))
  }, [data, metric])

  if (chartData.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-gray-500"
        style={{ height }}
      >
        No data available
      </div>
    )
  }

  const barWidth = Math.min(80, (100 / chartData.length) - 5)

  return (
    <div className="space-y-2">
      {title && (
        <h4 className="text-sm font-medium text-gray-400">{title}</h4>
      )}

      <div className="relative" style={{ height }}>
        {/* Grid lines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
          {[0, 25, 50, 75, 100].map((line) => (
            <div
              key={line}
              className="border-t border-gray-800 w-full"
              style={{ opacity: line === 0 ? 0 : 0.5 }}
            />
          ))}
        </div>

        {/* Bars */}
        <div className="absolute inset-0 flex items-end justify-around px-4">
          {chartData.map((item, index) => {
            const color = ALGORITHM_COLORS[item.algorithm] || '#64748b'
            const name = ALGORITHM_NAMES[item.algorithm] || item.algorithm

            return (
              <div
                key={item.algorithm}
                className="flex flex-col items-center"
                style={{ width: `${barWidth}%` }}
              >
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${item.percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="w-full rounded-t-lg relative group"
                  style={{ backgroundColor: color, minHeight: 4 }}
                >
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    <div className="bg-metro-darker px-2 py-1 rounded text-xs whitespace-nowrap border border-gray-700">
                      <span className="font-mono">{item.value.toFixed(2)}</span>
                    </div>
                  </div>
                </motion.div>

                <div className="mt-2 text-xs text-gray-400 text-center truncate w-full">
                  {name.split(' ')[0]}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function LineChart({ data = [], height = 150, color = '#0ea5e9' }) {
  const points = useMemo(() => {
    if (!data || data.length === 0) return ''

    const maxValue = Math.max(...data)
    const minValue = Math.min(...data)
    const range = maxValue - minValue || 1

    return data
      .map((value, index) => {
        const x = (index / (data.length - 1)) * 100
        const y = 100 - ((value - minValue) / range) * 100
        return `${x},${y}`
      })
      .join(' ')
  }, [data])

  if (data.length === 0) {
    return null
  }

  return (
    <div style={{ height }} className="relative">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        {/* Grid */}
        <line x1="0" y1="50" x2="100" y2="50" stroke="#374151" strokeWidth="0.5" />

        {/* Line */}
        <motion.polyline
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1 }}
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />

        {/* Area fill */}
        <motion.polygon
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.2 }}
          transition={{ duration: 0.5 }}
          points={`0,100 ${points} 100,100`}
          fill={color}
        />
      </svg>
    </div>
  )
}

function RadarChart({ data = [], labels = [], height = 200 }) {
  const numAxes = labels.length
  const angleStep = (2 * Math.PI) / numAxes
  const maxValue = Math.max(...data.flatMap((d) => d.values))

  const getPoint = (value, index) => {
    const angle = index * angleStep - Math.PI / 2
    const radius = (value / maxValue) * 40
    return {
      x: 50 + radius * Math.cos(angle),
      y: 50 + radius * Math.sin(angle),
    }
  }

  return (
    <div style={{ height }} className="relative">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {/* Grid circles */}
        {[20, 40].map((r) => (
          <circle
            key={r}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#374151"
            strokeWidth="0.5"
          />
        ))}

        {/* Axes */}
        {labels.map((_, index) => {
          const point = getPoint(maxValue, index)
          return (
            <line
              key={index}
              x1="50"
              y1="50"
              x2={point.x}
              y2={point.y}
              stroke="#374151"
              strokeWidth="0.5"
            />
          )
        })}

        {/* Data polygons */}
        {data.map((series, seriesIndex) => {
          const points = series.values
            .map((v, i) => {
              const p = getPoint(v, i)
              return `${p.x},${p.y}`
            })
            .join(' ')

          const color = ALGORITHM_COLORS[series.id] || '#64748b'

          return (
            <motion.polygon
              key={series.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: seriesIndex * 0.2 }}
              points={points}
              fill={color}
              fillOpacity={0.2}
              stroke={color}
              strokeWidth="1"
            />
          )
        })}

        {/* Labels */}
        {labels.map((label, index) => {
          const point = getPoint(maxValue * 1.2, index)
          return (
            <text
              key={label}
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[4px] fill-gray-400"
            >
              {label}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

PerformanceChart.Line = LineChart
PerformanceChart.Radar = RadarChart

export default PerformanceChart
