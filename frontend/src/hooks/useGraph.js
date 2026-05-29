import { useState, useEffect, useCallback } from 'react'
import { graphApi } from '../services/api'

export function useGraph(autoLoad = true) {
  const [graph, setGraph] = useState({ nodes: [], edges: [] })
  const [bounds, setBounds] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const loadGraph = useCallback(async (limit = 500) => {
    setLoading(true)
    setError(null)
    try {
      const data = await graphApi.getData(limit)
      setGraph({
        nodes: data.nodes || [],
        edges: data.edges || [],
        totalNodes: data.total_nodes,
        totalEdges: data.total_edges,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadBounds = useCallback(async () => {
    try {
      const data = await graphApi.getBounds()
      setBounds(data)
    } catch (err) {
      console.error('Failed to load bounds:', err)
    }
  }, [])

  const loadStats = useCallback(async () => {
    try {
      const data = await graphApi.getStats()
      setStats(data)
    } catch (err) {
      console.error('Failed to load stats:', err)
    }
  }, [])

  const findNearestNode = useCallback(async (lat, lng) => {
    try {
      return await graphApi.getNearestNode(lat, lng)
    } catch (err) {
      console.error('Failed to find nearest node:', err)
      return null
    }
  }, [])

  const getSubgraph = useCallback(async (lat, lng, radius = 50) => {
    try {
      return await graphApi.getSubgraph(lat, lng, radius)
    } catch (err) {
      console.error('Failed to get subgraph:', err)
      return null
    }
  }, [])

  useEffect(() => {
    if (autoLoad) {
      loadBounds()
      loadStats()
    }
  }, [autoLoad, loadBounds, loadStats])

  return {
    graph,
    bounds,
    stats,
    loading,
    error,
    loadGraph,
    loadBounds,
    loadStats,
    findNearestNode,
    getSubgraph,
  }
}

export default useGraph
