/**
 * re-prompt API Client
 * Handles communication with the FastAPI backend.
 */
import type { AnalysisResponse } from './store/useStore'

const API_BASE = 'http://localhost:8000'

/**
 * Check if the backend is reachable.
 */
export async function checkHealth(): Promise<boolean> {
    try {
        const res = await fetch(`${API_BASE}/api/v1/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000),
        })
        return res.ok
    } catch {
        return false
    }
}

/**
 * Analyze two files for prompt diff.
 */
export async function analyzePrompt(
    fileA: File,
    fileB: File,
    configStr: string
): Promise<AnalysisResponse> {
    const formData = new FormData()
    formData.append('file_a', fileA)
    formData.append('file_b', fileB)
    formData.append('config', configStr)

    const response = await fetch(`${API_BASE}/api/v1/analyze`, {
        method: 'POST',
        body: formData,
    })

    if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error')
        throw new Error(`Analysis failed (${response.status}): ${errorText}`)
    }

    const data: AnalysisResponse = await response.json()
    return data
}
