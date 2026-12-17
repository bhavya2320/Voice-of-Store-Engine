import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BadgeCheck,
  CircleAlert,
  MapPinned,
  MessageSquareMore,
  Store,
} from 'lucide-react'
import MetricCard from '../components/MetricCard.jsx'
import Panel from '../components/Panel.jsx'
import { getOverview, getRegions, getWeeklyTrends } from '../services/api.js'

const REGION_COLORS = ['#5268a5', '#37a58a', '#8a79bd', '#e5a545', '#7185b8']
const UNKNOWN_REGION_COLOR = '#d39a45'
const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

function LoadingState() {
  return (
    <div role="status" aria-label="Loading regional data" className="space-y-5">
      <span className="sr-only">Loading regional data…</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-[142px] animate-pulse rounded-2xl border border-slate-200/80 bg-white"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-[350px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
        <div className="h-[350px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
      </div>
    </div>
  )
}

function EmptyState({ children }) {
  return (
    <div className="flex min-h-40 items-center justify-center px-6 text-center text-xs text-slate-500">
      {children}
    </div>
  )
}

function formatWeek(date) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function RegionalIntelligence() {
  const [data, setData] = useState(null)
  const [selectedRegion, setSelectedRegion] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadRegionalData() {
      setLoading(true)
      setError('')
      try {
        const [regions, overview, weeklyTrends] = await Promise.all([
          getRegions(controller.signal),
          getOverview(controller.signal),
          getWeeklyTrends(controller.signal),
        ])
        setData({ regions, overview, weeklyTrends })
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load regional data.',
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadRegionalData()
    return () => controller.abort()
  }, [retryKey])

  const selected = data?.regions.regions.find(
    (region) => region.region === selectedRegion,
  )
  const selectedName = selected ? selected.region : 'All regions'
  const selectedCount = selected
    ? selected.count
    : (data?.regions.total_feedback ?? 0)
  const selectedShare = selected
    ? selected.percentage
    : data
      ? 100
      : 0

  const metricCards = data
    ? [
        {
          label: `${selectedName} feedback`,
          value: formatNumber(selectedCount),
          detail: selected
            ? 'Feedback records in the selected region'
            : 'Feedback records across all regions',
          icon: MessageSquareMore,
          tone: 'indigo',
        },
        {
          label: 'Share of feedback',
          value: `${selectedShare}%`,
          detail: selected
            ? 'Share of total feedback records'
            : 'All regions combined',
          icon: MapPinned,
          tone: 'teal',
        },
        {
          label: 'Feedback with store ID',
          value: formatNumber(data.overview.feedback_with_store_id),
          detail: 'Overall count; not broken down by region',
          icon: Store,
          tone: 'indigo',
        },
        {
          label: 'Feedback missing store ID',
          value: formatNumber(data.overview.feedback_without_store_id),
          detail: 'Overall count; region cannot be assigned',
          icon: CircleAlert,
          tone: 'amber',
        },
      ]
    : []

  const chartRegions = data?.regions.regions ?? []
  const weeklyData = data?.weeklyTrends.weeks ?? []
  const selectedDisplayName = selectedRegion || 'All regions'

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5268a5]">
            Store listening dashboard
          </p>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
            Regional Intelligence
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Compare feedback volume across known and unknown regions.
          </p>
        </div>
        {data && (
          <label className="flex w-fit items-center gap-2 text-[11px] font-medium text-slate-600">
            <span>Inspect region</span>
            <select
              value={selectedRegion}
              onChange={(event) => setSelectedRegion(event.target.value)}
              className="h-10 min-w-40 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50"
            >
              <option value="">All regions</option>
              {chartRegions.map((region) => (
                <option key={region.region} value={region.region}>
                  {region.region}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {loading && <LoadingState />}

      {!loading && error && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-rose-900">
            Regional data could not be loaded
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-rose-800">{error}</p>
          <p className="mt-2 text-xs text-slate-500">
            Check that the FastAPI backend is running and that
            <code className="mx-1 rounded bg-slate-100 px-1 py-0.5">
              VITE_API_BASE_URL
            </code>
            points to it.
          </p>
          <button
            type="button"
            onClick={() => setRetryKey((key) => key + 1)}
            className="mt-4 rounded-lg bg-[#101b34] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
          >
            Retry
          </button>
        </section>
      )}

      {!loading && !error && data && (
        <>
          <div
            role="note"
            className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5 text-[11px] leading-relaxed text-indigo-900"
          >
            <span className="mt-0.5 shrink-0 rounded-md bg-white p-1.5 text-indigo-600 shadow-sm">
              <BadgeCheck size={15} aria-hidden="true" />
            </span>
            <p>
              <span className="font-semibold">Data scope:</span> regional
              figures are actual feedback counts. The {formatNumber(data.overview.labelled_records)}{' '}
              supplied training labels are not broken down by region here and
              are not predictions.
            </p>
          </div>

          <section
            aria-label="Regional summary"
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            {metricCards.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </section>

          <section
            aria-label="Regional charts"
            className="grid gap-5 xl:grid-cols-2"
          >
            <Panel
              title="Feedback by region"
              subtitle="Actual feedback records and share of the total"
              action={
                <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                  {chartRegions.length} groups
                </span>
              }
            >
              {chartRegions.length === 0 ? (
                <EmptyState>No regional feedback data is available.</EmptyState>
              ) : (
                <>
                  <div className="h-[320px] w-full px-3 pb-4 pt-5 sm:px-5">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartRegions}
                        layout="vertical"
                        margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid
                          horizontal={false}
                          stroke="#edf0f5"
                          strokeDasharray="3 5"
                        />
                        <XAxis
                          type="number"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#8a93a5', fontSize: 10 }}
                          tickFormatter={formatNumber}
                        />
                        <YAxis
                          type="category"
                          dataKey="region"
                          width={112}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#647084', fontSize: 10 }}
                        />
                        <Tooltip
                          formatter={(value, _name, item) => [
                            `${formatNumber(value)} records (${item.payload.percentage}%)`,
                            'Feedback',
                          ]}
                          contentStyle={{
                            border: '1px solid #e8ebf1',
                            borderRadius: 12,
                            boxShadow: '0 8px 24px rgba(15,23,42,.08)',
                            fontSize: 11,
                          }}
                        />
                        <Bar dataKey="count" name="Feedback" radius={[0, 6, 6, 0]}>
                          {chartRegions.map((region, index) => {
                            const isUnknown = region.region === 'Unknown region'
                            const isSelected =
                              selectedRegion && region.region === selectedRegion
                            const fill = isUnknown
                              ? UNKNOWN_REGION_COLOR
                              : isSelected
                                ? '#344a86'
                                : REGION_COLORS[index % REGION_COLORS.length]
                            return <Cell key={region.region} fill={fill} />
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="grid gap-x-6 gap-y-2 border-t border-slate-100 px-5 py-4 sm:grid-cols-2 sm:px-6">
                    {chartRegions.map((region, index) => {
                      const isUnknown = region.region === 'Unknown region'
                      return (
                        <li
                          key={region.region}
                          className="flex items-center justify-between gap-3 text-[10px]"
                        >
                          <span className="flex min-w-0 items-center gap-2 text-slate-600">
                            <span
                              className="size-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: isUnknown
                                  ? UNKNOWN_REGION_COLOR
                                  : REGION_COLORS[
                                      index % REGION_COLORS.length
                                    ],
                              }}
                            />
                            <span className="truncate">{region.region}</span>
                          </span>
                          <span className="shrink-0 font-semibold text-slate-700">
                            {formatNumber(region.count)} · {region.percentage}%
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  <div className="border-t border-slate-100 px-6 py-3 text-[10px] text-slate-500">
                    Select a region above to highlight and inspect its total.
                    Unknown region is kept separate.
                  </div>
                </>
              )}
            </Panel>

            <Panel
              title="Weekly feedback context"
              subtitle="All-region totals from the supplied week calendar"
              action={
                <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                  {weeklyData.length} weeks
                </span>
              }
            >
              {weeklyData.length === 0 ? (
                <EmptyState>No weekly feedback data is available.</EmptyState>
              ) : (
                <>
                  <div className="h-[320px] w-full px-2 pb-4 pt-5 sm:px-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={weeklyData}
                        margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="regionalWeeklyFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#5268a5"
                              stopOpacity={0.19}
                            />
                            <stop
                              offset="95%"
                              stopColor="#5268a5"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          vertical={false}
                          stroke="#edf0f5"
                          strokeDasharray="3 5"
                        />
                        <XAxis
                          dataKey="week_start"
                          tickFormatter={formatWeek}
                          interval="preserveStartEnd"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#8a93a5', fontSize: 10 }}
                          dy={9}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#8a93a5', fontSize: 10 }}
                          tickFormatter={formatNumber}
                          width={48}
                        />
                        <Tooltip
                          labelFormatter={(value) => `Week of ${value}`}
                          formatter={(value) => [
                            `${formatNumber(value)} records`,
                            'All regions',
                          ]}
                          contentStyle={{
                            border: '1px solid #e8ebf1',
                            borderRadius: 12,
                            boxShadow: '0 8px 24px rgba(15,23,42,.08)',
                            fontSize: 11,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="feedback_count"
                          name="All regions"
                          stroke="#5268a5"
                          strokeWidth={2.5}
                          fill="url(#regionalWeeklyFill)"
                          activeDot={{ r: 4, strokeWidth: 0 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="border-t border-slate-100 px-6 py-3 text-[10px] leading-relaxed text-amber-800">
                    The weekly endpoint is not region-filtered. This chart stays
                    at all-region totals when {selectedDisplayName} is selected.
                  </div>
                </>
              )}
            </Panel>
          </section>

          <Panel
            title={selected ? `${selected.region} details` : 'Regional data coverage'}
            subtitle={
              selected
                ? 'Available summary for the selected region'
                : 'Coverage information available from the current APIs'
            }
          >
            {selected ? (
              <div className="grid gap-4 px-5 pb-6 pt-4 sm:grid-cols-2 sm:px-6">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Feedback records
                  </p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">
                    {formatNumber(selected.count)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {selected.percentage}% of all feedback
                  </p>
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-900">
                    Store-level breakdown unavailable
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-amber-900">
                    The regional API does not return store counts, store names,
                    or per-store feedback for this region.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 px-5 pb-6 pt-4 sm:grid-cols-2 sm:px-6">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Stores in master data
                  </p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">
                    {formatNumber(data.overview.stores)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Across {formatNumber(data.overview.regions)} known regions
                  </p>
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-900">
                    Per-region store coverage unavailable
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-amber-900">
                    Overall, {formatNumber(data.overview.feedback_with_store_id)}{' '}
                    feedback records have a store ID and{' '}
                    {formatNumber(data.overview.feedback_without_store_id)} do
                    not. The APIs do not provide these counts by region or
                    store-level regional details.
                  </p>
                </div>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  )
}

export default RegionalIntelligence
