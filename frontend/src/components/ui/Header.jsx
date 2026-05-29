import { useState, useEffect } from 'react'
import { Activity, Wifi, WifiOff } from 'lucide-react'

function Header() {
  const [status, setStatus] = useState({ connected: false, nodes: 0, edges: 0 })

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/graph/info')
        if (res.ok) {
          const data = await res.json()
          setStatus({ connected: true, nodes: data.nodes, edges: data.edges })
        }
      } catch {
        setStatus({ connected: false, nodes: 0, edges: 0 })
      }
    }

    checkHealth()
    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="h-14 bg-metro-darker border-b border-gray-800 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-semibold">
          <span className="text-gradient">MetroMind</span>
        </h1>
        <span className="text-sm text-gray-500">|</span>
        <span className="text-sm text-gray-400">Koramangala, Bengaluru</span>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-400">
            <Activity className="w-4 h-4" />
            <span>{status.nodes.toLocaleString()} nodes</span>
          </div>
          <div className="text-gray-600">|</div>
          <div className="text-gray-400">
            {status.edges.toLocaleString()} edges
          </div>
        </div>

        <div className="flex items-center gap-2">
          {status.connected ? (
            <>
              <Wifi className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-500">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-500" />
              <span className="text-sm text-red-500">Disconnected</span>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
