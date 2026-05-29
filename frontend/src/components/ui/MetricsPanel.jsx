import { motion } from 'framer-motion'
import clsx from 'clsx'

function MetricCard({ label, value, unit, icon: Icon, trend, color = 'primary' }) {
  const colors = {
    primary: 'from-primary-500 to-primary-700',
    green: 'from-green-500 to-green-700',
    orange: 'from-orange-500 to-orange-700',
    red: 'from-red-500 to-red-700',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-metro-darker rounded-xl p-4 border border-gray-800"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{label}</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-white">{value}</span>
            {unit && <span className="text-sm text-gray-500">{unit}</span>}
          </div>
          {trend && (
            <p className={clsx(
              'text-xs mt-1',
              trend > 0 ? 'text-green-400' : 'text-red-400'
            )}>
              {trend > 0 ? '+' : ''}{trend}% from baseline
            </p>
          )}
        </div>
        {Icon && (
          <div className={clsx(
            'w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center',
            colors[color]
          )}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
    </motion.div>
  )
}

function MetricsPanel({ metrics }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {metrics.map((metric, index) => (
        <MetricCard key={index} {...metric} />
      ))}
    </div>
  )
}

MetricsPanel.Card = MetricCard

export default MetricsPanel
