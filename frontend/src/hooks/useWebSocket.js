import { useState, useEffect, useCallback, useRef } from 'react'
import { generateClientId } from '../utils/helpers'

const WS_BASE = `ws://${window.location.hostname}:${window.location.port || 8000}`

export function useWebSocket(autoConnect = false) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState(null)
  const [messages, setMessages] = useState([])
  const [error, setError] = useState(null)
  const [graphInfo, setGraphInfo] = useState(null)
  const wsRef = useRef(null)
  const clientIdRef = useRef(generateClientId())
  const messageHandlersRef = useRef({})

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    const url = `${WS_BASE}/ws/algorithm/${clientIdRef.current}`
    wsRef.current = new WebSocket(url)

    wsRef.current.onopen = () => {
      setIsConnected(true)
      setError(null)
    }

    wsRef.current.onclose = () => {
      setIsConnected(false)
    }

    wsRef.current.onerror = (event) => {
      setError('WebSocket connection error')
      console.error('WebSocket error:', event)
    }

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        setLastMessage(data)
        setMessages((prev) => [...prev.slice(-99), data])

        if (data.type === 'connected') {
          setGraphInfo({
            nodes: data.graph_nodes,
            edges: data.graph_edges,
          })
        }

        const handler = messageHandlersRef.current[data.type]
        if (handler) {
          handler(data)
        }
      } catch (err) {
        console.error('Failed to parse message:', err)
      }
    }
  }, [])

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  const send = useCallback((message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
      return true
    }
    console.warn('WebSocket not connected')
    return false
  }, [])

  const onMessage = useCallback((type, handler) => {
    messageHandlersRef.current[type] = handler
    return () => {
      delete messageHandlersRef.current[type]
    }
  }, [])

  const clearMessages = useCallback(() => {
    setMessages([])
  }, [])

  const runAlgorithm = useCallback((algorithm, origin, destination, delayMs = 50) => {
    send({
      action: 'run',
      algorithm,
      origin,
      destination,
      delay_ms: delayMs,
    })
  }, [send])

  const runMST = useCallback((algorithm = 'prim', maxNodes = 100, delayMs = 100) => {
    send({
      action: 'run_mst',
      algorithm,
      max_nodes: maxNodes,
      delay_ms: delayMs,
    })
  }, [send])

  const runTSP = useCallback((nodes, algorithm = '2opt', delayMs = 100) => {
    send({
      action: 'run_tsp',
      nodes,
      algorithm,
      delay_ms: delayMs,
    })
  }, [send])

  const runColoring = useCallback((maxNodes = 200, delayMs = 30) => {
    send({
      action: 'run_coloring',
      max_nodes: maxNodes,
      delay_ms: delayMs,
    })
  }, [send])

  const runRL = useCallback((origin, destination, episodes = 100, delayMs = 10) => {
    send({
      action: 'run_rl',
      origin,
      destination,
      episodes,
      delay_ms: delayMs,
    })
  }, [send])

  const runGNN = useCallback((origin, destination, numLayers = 3, delayMs = 100) => {
    send({
      action: 'run_gnn',
      origin,
      destination,
      num_layers: numLayers,
      delay_ms: delayMs,
    })
  }, [send])

  const compareAlgorithms = useCallback((origin, destination, algorithms) => {
    send({
      action: 'compare',
      origin,
      destination,
      algorithms,
    })
  }, [send])

  const subscribe = useCallback((topic) => {
    send({ action: 'subscribe', topic })
  }, [send])

  const getStatus = useCallback(() => {
    send({ action: 'status' })
  }, [send])

  const ping = useCallback(() => {
    send({ action: 'ping', timestamp: Date.now() })
  }, [send])

  useEffect(() => {
    if (autoConnect) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [autoConnect, connect, disconnect])

  return {
    isConnected,
    lastMessage,
    messages,
    error,
    graphInfo,
    connect,
    disconnect,
    send,
    onMessage,
    clearMessages,
    runAlgorithm,
    runMST,
    runTSP,
    runColoring,
    runRL,
    runGNN,
    compareAlgorithms,
    subscribe,
    getStatus,
    ping,
    clientId: clientIdRef.current,
  }
}

export default useWebSocket
