import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FilterX,
  LoaderCircle,
  Search,
} from 'lucide-react'
import Panel from '../components/Panel.jsx'
import { getChannels, getFeedback, searchFeedbackById } from '../services/api.js'

const PAGE_SIZE = 20
const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

function FeedbackExplorer() {
  const [search, setSearch] = useState('')
  const [channel, setChannel] = useState('')
  const [storeId, setStoreId] = useState('')
  const [offset, setOffset] = useState(0)
  const isIdSearch = search.trim().toLocaleLowerCase().startsWith('fb-')

  const [draftSearch, setDraftSearch] = useState(search)
  const [draftChannel, setDraftChannel] = useState(channel)
  const [draftStoreId, setDraftStoreId] = useState(storeId)
  const [channels, setChannels] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [channelError, setChannelError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getChannels(controller.signal)
      .then((response) =>
        setChannels(response.channels.map((item) => item.channel)),
      )
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setChannelError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load channel options.',
          )
        }
      })
    return () => controller.abort()
  }, [])

  const requestOffset = isIdSearch ? 0 : offset

  useEffect(() => {
    const controller = new AbortController()

    async function loadFeedback() {
      setLoading(true)
      setError('')
      try {
        const response = isIdSearch
          ? await searchFeedbackById({
              feedbackId: search,
              channel,
              storeId,
              signal: controller.signal,
            })
          : await getFeedback({
              limit: PAGE_SIZE,
              offset: requestOffset,
              channel,
              storeId,
              search,
              signal: controller.signal,
            })
        setResult({ ...response, idSearch: isIdSearch })
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load feedback records.',
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadFeedback()
    return () => controller.abort()
  }, [channel, isIdSearch, requestOffset, retryKey, search, storeId])

  const handleApplyFilters = (event) => {
    event.preventDefault()
    setSearch(draftSearch.trim())
    setChannel(draftChannel)
    setStoreId(draftStoreId.trim())
    setOffset(0)
  }

  const handleClearFilters = () => {
    setDraftSearch('')
    setDraftChannel('')
    setDraftStoreId('')
    setSearch('')
    setChannel('')
    setStoreId('')
    setOffset(0)
  }

  const pageItems =
    result?.idSearch
      ? result.items.slice(offset, offset + PAGE_SIZE)
      : result?.items ?? []
  const total = result?.total ?? 0
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasPrevious = offset > 0
  const hasNext = offset + PAGE_SIZE < total
  const firstItem = total === 0 ? 0 : offset + 1
  const lastItem = Math.min(offset + PAGE_SIZE, total)

  return (
    <div className="space-y-6 sm:space-y-7">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5268a5]">
          Store listening dashboard
        </p>
        <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
          Feedback Explorer
        </h1>
        <p className="mt-1.5 text-[13px] text-slate-500">
          Search and review feedback records from the source dataset.
        </p>
      </div>

      <div
        role="note"
        className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5 text-[11px] leading-relaxed text-indigo-900"
      >
        <span className="mt-0.5 shrink-0 rounded-md bg-white p-1.5 text-indigo-600 shadow-sm">
          <CircleAlert size={15} aria-hidden="true" />
        </span>
        <p>
          <span className="font-semibold">Training labels:</span> the current
          feedback API response does not include per-record issue type,
          severity, or actionable fields. No labels or model predictions are
          inferred on this page.
        </p>
      </div>

      <Panel
        title="Find feedback"
        subtitle="Filters are sent to the backend and reset pagination when applied."
      >
        <form
          onSubmit={handleApplyFilters}
          className="grid gap-3 px-5 pb-5 pt-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4"
        >
          <label className="sm:col-span-2 lg:col-span-1">
            <span className="mb-1.5 block text-[10px] font-semibold text-slate-600">
              Search text or feedback ID
            </span>
            <span className="relative block">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
                placeholder="Search feedback or FB-..."
                maxLength={200}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
              />
            </span>
          </label>

          <label>
            <span className="mb-1.5 block text-[10px] font-semibold text-slate-600">
              Channel
            </span>
            <select
              value={draftChannel}
              onChange={(event) => setDraftChannel(event.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-xs text-slate-700 outline-none transition focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            >
              <option value="">All channels</option>
              {channels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {channelError && (
              <span className="mt-1 block text-[10px] text-amber-700">
                Channel choices could not be loaded.
              </span>
            )}
          </label>

          <label>
            <span className="mb-1.5 block text-[10px] font-semibold text-slate-600">
              Store ID
            </span>
            <input
              type="search"
              value={draftStoreId}
              onChange={(event) => setDraftStoreId(event.target.value)}
              placeholder="Exact store ID"
              maxLength={100}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </label>

          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
            <button
              type="submit"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#101b34] px-4 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
            >
              <Search size={14} aria-hidden="true" />
              Apply filters
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              aria-label="Clear all filters"
              title="Clear all filters"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              <FilterX size={16} aria-hidden="true" />
            </button>
          </div>
        </form>
      </Panel>

      {error && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-rose-900">
            Feedback could not be loaded
          </h2>
          <p className="mt-1.5 text-xs text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => setRetryKey((key) => key + 1)}
            className="mt-3 rounded-lg bg-[#101b34] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
          >
            Retry
          </button>
        </section>
      )}

      <Panel
        title="Feedback records"
        subtitle={
          result
            ? `${formatNumber(total)} matching records`
            : 'Records returned by the feedback API'
        }
        action={
          !loading &&
          !error &&
          result && (
            <span className="text-[10px] text-slate-500">
              {total > 0
                ? `Showing ${formatNumber(firstItem)}–${formatNumber(lastItem)}`
                : 'No results'}
            </span>
          )
        }
      >
        {loading ? (
          <div
            role="status"
            className="flex min-h-64 items-center justify-center gap-2 text-xs text-slate-500"
          >
            <LoaderCircle
              size={17}
              className="animate-spin text-[#5268a5]"
              aria-hidden="true"
            />
            {isIdSearch
              ? 'Searching paginated feedback for matching IDs…'
              : 'Loading feedback records…'}
          </div>
        ) : error ? (
          <div className="min-h-24" />
        ) : pageItems.length === 0 ? (
          <div className="flex min-h-64 items-center justify-center px-6 text-center">
            <div>
              <p className="text-sm font-semibold text-slate-700">
                No feedback found
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Try another search term or adjust the filters.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto pt-3">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/70 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                    <th scope="col" className="px-6 py-3 font-semibold">
                      Feedback ID
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Channel
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Store ID
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Rating
                    </th>
                    <th scope="col" className="px-6 py-3 font-semibold">
                      Feedback text
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item) => (
                    <tr
                      key={item.feedback_id}
                      className="border-b border-slate-100 align-top last:border-0"
                    >
                      <td className="whitespace-nowrap px-6 py-4 text-[10px] font-semibold text-slate-600">
                        {item.feedback_id || 'Unknown'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[10px] text-slate-500">
                        {item.created_at
                          ? item.created_at.replace('T', ' ')
                          : 'Unknown'}
                      </td>
                      <td className="px-4 py-4 text-[11px] text-slate-600">
                        {item.channel || 'Unknown'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-600">
                        {item.store_id || 'Unknown'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-600">
                        {item.rating ?? 'Not provided'}
                      </td>
                      <td className="max-w-[460px] px-6 py-4 text-[11px] leading-relaxed text-slate-700">
                        <p className="whitespace-pre-wrap break-words">
                          {item.text || 'No feedback text provided'}
                        </p>
                        <span className="mt-2 inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-medium text-slate-500">
                          No prediction shown
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[11px] text-slate-500">
                Page {pageNumber} of {pageCount}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!hasPrevious || loading}
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!hasNext || loading}
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}

export default FeedbackExplorer
