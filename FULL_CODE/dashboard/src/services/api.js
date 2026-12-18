const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
const API_BASE_URL = (
  configuredApiBaseUrl || 'http://localhost:8000'
).replace(/\/+$/, '')

async function requestJson(path, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    let message = `API request failed (${response.status})`
    const body = await response.text()
    if (body) {
      try {
        const errorBody = JSON.parse(body)
        if (typeof errorBody.detail === 'string') {
          message = errorBody.detail
        }
      } catch {
        message = `${message}: ${body}`
      }
    }
    throw new Error(message)
  }

  return response.json()
}

export function getOverview(signal) {
  return requestJson('/api/overview', { signal })
}

export function getChannels(signal) {
  return requestJson('/api/channels', { signal })
}

export function getRegions(signal) {
  return requestJson('/api/regions', { signal })
}

export function getTaxonomy(signal) {
  return requestJson('/api/taxonomy', { signal })
}

export function getIncidents(signal) {
  return requestJson('/api/incidents', { signal })
}

export function getWeeklyTrends(signal) {
  return requestJson('/api/weekly-trends', { signal })
}

export function getFeedback({
  limit = 5,
  offset = 0,
  channel,
  storeId,
  search,
  signal,
} = {}) {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  })
  if (channel) params.set('channel', channel)
  if (storeId) params.set('store_id', storeId)
  if (search) params.set('search', search)
  return requestJson(`/api/feedback?${params}`, { signal })
}

export async function searchFeedbackById({
  feedbackId,
  channel,
  storeId,
  signal,
}) {
  const query = feedbackId.trim().toLocaleLowerCase()
  const pageSize = 500
  const matches = []
  let offset = 0

  // The backend search parameter only matches feedback text, so IDs are scanned by page.
  while (true) {
    const page = await getFeedback({
      limit: pageSize,
      offset,
      channel,
      storeId,
      signal,
    })
    const total = page.total
    const pageMatches = page.items.filter((item) =>
      item.feedback_id.toLocaleLowerCase().includes(query),
    )
    matches.push(...pageMatches)

    if (
      pageMatches.some(
        (item) => item.feedback_id.toLocaleLowerCase() === query,
      )
    ) {
      return {
        total: 1,
        items: pageMatches.filter(
          (item) => item.feedback_id.toLocaleLowerCase() === query,
        ),
      }
    }

    offset += page.limit
    if (offset >= total) break
  }

  return { total: matches.length, items: matches }
}

export function getOverviewDashboardData(signal) {
  return Promise.all([
    getOverview(signal),
    getChannels(signal),
    getRegions(signal),
    getWeeklyTrends(signal),
    getFeedback({ limit: 5, signal }),
  ]).then(([overview, channels, regions, weeklyTrends, feedback]) => ({
    overview,
    channels,
    regions,
    weeklyTrends,
    feedback,
  }))
}
