import { useState, useCallback } from 'react'
import { algorithmsApi, routingApi } from '../services/api'

export function useAlgorithm() {
  const [result, setResult] = useState(null)
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [metrics, setMetrics] = useState(null)

  const reset = useCallback(() => {
    setResult(null)
    setSteps([])
    setCurrentStep(0)
    setError(null)
    setMetrics(null)
  }, [])

  const runAlgorithm = useCallback(async (algorithm, origin, destination, includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await routingApi.findRoute(origin, destination, algorithm, includeSteps)
      setResult(data)

      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }

      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runMST = useCallback(async (algorithm = 'prim', maxNodes = 100, includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runMST(algorithm, maxNodes, includeSteps)
      setResult(data)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runTSP = useCallback(async (nodes, algorithm = '2opt', includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runTSP(nodes, algorithm, includeSteps)
      setResult(data)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runColoring = useCallback(async (maxNodes = 200, includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runColoring(maxNodes, includeSteps)
      setResult(data)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runKnapsack = useCallback(async (budget = 10000, maxEdges = 50, algorithm = 'dp', includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runKnapsack(budget, maxEdges, algorithm, includeSteps)
      setResult(data)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runRL = useCallback(async (origin, destination, episodes = 100, learningRate = 0.1, includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runRL(origin, destination, episodes, learningRate, includeSteps)
      setResult(data)
      setMetrics(data.metrics)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const runGNN = useCallback(async (origin, destination, numLayers = 3, embeddingDim = 16, includeSteps = false) => {
    setLoading(true)
    setError(null)
    setSteps([])
    setCurrentStep(0)

    try {
      const data = await algorithmsApi.runGNN(origin, destination, numLayers, embeddingDim, includeSteps)
      setResult(data)
      setMetrics(data.metrics)
      if (includeSteps && data.steps) {
        setSteps(data.steps)
      }
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const compareAI = useCallback(async (origin, destination) => {
    setLoading(true)
    setError(null)

    try {
      const data = await algorithmsApi.compareAI(origin, destination)
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const compareAlgorithms = useCallback(async (origin, destination, algorithms) => {
    setLoading(true)
    setError(null)

    try {
      const data = await routingApi.compare(origin, destination, algorithms)
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const benchmark = useCallback(async (origin, destination, iterations = 5) => {
    setLoading(true)
    setError(null)

    try {
      const data = await algorithmsApi.benchmark(
        origin.lat,
        origin.lng,
        destination.lat,
        destination.lng,
        iterations
      )
      return data
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const playSteps = useCallback(async (delayMs = 100) => {
    if (steps.length === 0) return

    setIsPlaying(true)
    for (let i = 0; i < steps.length; i++) {
      if (!isPlaying) break
      setCurrentStep(i)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
    setIsPlaying(false)
  }, [steps, isPlaying])

  const pauseSteps = useCallback(() => {
    setIsPlaying(false)
  }, [])

  const resetSteps = useCallback(() => {
    setCurrentStep(0)
    setIsPlaying(false)
  }, [])

  const goToStep = useCallback((stepIndex) => {
    if (stepIndex >= 0 && stepIndex < steps.length) {
      setCurrentStep(stepIndex)
    }
  }, [steps.length])

  return {
    result,
    steps,
    currentStep,
    loading,
    error,
    isPlaying,
    metrics,
    reset,
    runAlgorithm,
    runMST,
    runTSP,
    runColoring,
    runKnapsack,
    runRL,
    runGNN,
    compareAI,
    compareAlgorithms,
    benchmark,
    playSteps,
    pauseSteps,
    resetSteps,
    goToStep,
    currentStepData: steps[currentStep] || null,
    progress: steps.length > 0 ? (currentStep + 1) / steps.length : 0,
  }
}

export default useAlgorithm
