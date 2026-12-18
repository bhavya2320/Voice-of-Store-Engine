import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  CircleHelp,
  MapPin,
  MapPinOff,
  MapPinned,
  MessageSquareMore,
  RefreshCw,
  Store,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MetricCard from '../components/MetricCard.jsx'
import Panel from '../components/Panel.jsx'
import { getOverviewDashboardData } from '../services/api.js'

const CHANNEL_COLORS = ['#5268a5', '#37a58a', '#e5a545', '#8a79bd', '#c4ccda']

const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

function LoadingState() {
  return (
    <div role="status" className="space-y-5" aria-label="Loading overview data">
      <span className="sr-only">Loading overview data…</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 7 }, (_, index) => (
          <div
            key={index}
            className="h-[142px] animate-pulse rounded-2xl border border-slate-200/80 bg-white"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="h-[350px] animate-pulse rounded-2xl border border-slate-200/80 bg-white xl:col-span-8" />
        <div className="h-[350px] animate-pulse rounded-2xl border border-slate-200/80 bg-white xl:col-span-4" />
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

function formatTimestamp(value) {
  return value ? value.replace('T', ' ') : 'Not provided'
}

function Overview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadOverview() {
      setLoading(true)
      setError('')
      try {
        const result = await getOverviewDashboardData(controller.signal)
        setData(result)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load dashboard data.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadOverview()
    return () => controller.abort()
  }, [reloadKey])

  const metrics = data
    ? [
        {
          label: 'Total feedback',
          value: formatNumber(data.overview.total_feedback),
          detail: 'Feedback records in the source dataset',
          icon: MessageSquareMore,
          tone: 'indigo',
        },
        {
          label: 'With store ID',
          value: formatNumber(data.overview.feedback_with_store_id),
          detail: 'Store ID supplied on the feedback record',
          icon: MapPin,
          tone: 'teal',
        },
        {
          label: 'Missing store ID',
          value: formatNumber(data.overview.feedback_without_store_id),
          detail: 'Shown separately as unknown region',
          icon: MapPinOff,
          tone: 'amber',
        },
        {
          label: 'Supplied training labels',
          value: formatNumber(data.overview.labelled_records),
          detail: 'Existing labels only; not model predictions',
          icon: BadgeCheck,
          tone: 'teal',
        },
        {
          label: 'No supplied label',
          value: formatNumber(data.overview.records_without_supplied_labels),
          detail: 'No label or prediction inferred',
          icon: CircleHelp,
          tone: 'amber',
        },
        {
          label: 'Stores',
          value: formatNumber(data.overview.stores),
          detail: 'In the store master dataset',
          icon: Store,
          tone: 'indigo',
        },
        {
          label: 'Regions',
          value: formatNumber(data.overview.regions),
          detail: 'In the store master dataset',
          icon: MapPinned,
          tone: 'rose',
        },
      ]
    : []

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5268a5]">
            Store listening dashboard
          </p>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
            Overview
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Feedback coverage and activity from the source datasets.
          </p>
        </div>
        {data && (
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Backend data connected
          </div>
        )}
      </div>

      {loading && <LoadingState />}

      {!loading && error && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-rose-900">
            Dashboard data could not be loaded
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
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#101b34] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </section>
      )}

      {!loading && !error && data && (
        <>
          <div
            role="note"
            className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5 text-[11px] leading-relaxed text-indigo-900 sm:items-center"
          >
            <span className="mt-0.5 shrink-0 rounded-md bg-white p-1.5 text-indigo-600 shadow-sm sm:mt-0">
              <BadgeCheck size={15} aria-hidden="true" />
            </span>
            <p>
              <span className="font-semibold">Label coverage:</span>{' '}
              {formatNumber(data.overview.labelled_records)} records have
              supplied training labels. The other{' '}
              {formatNumber(data.overview.records_without_supplied_labels)} do
              not have supplied labels. No model predictions or inferred
              actionability are displayed.
            </p>
          </div>

          <section
            aria-label="Feedback summary metrics"
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </section>

          <section
            aria-label="Feedback activity charts"
            className="grid gap-5 xl:grid-cols-12"
          >
            <Panel
              title="Weekly feedback trend"
              subtitle="Feedback records grouped by the supplied calendar weeks"
              className="xl:col-span-8"
              action={
                <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                  {data.weeklyTrends.weeks.length} weeks
                </span>
              }
            >
              {data.weeklyTrends.weeks.length === 0 ? (
                <EmptyState>No weekly feedback data is available.</EmptyState>
              ) : (
                <>
                  <div className="h-[270px] w-full px-2 pb-3 pt-4 sm:px-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={data.weeklyTrends.weeks}
                        margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="feedbackFill"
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
                            formatNumber(value),
                            'Feedback records',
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
                          name="Feedback records"
                          stroke="#5268a5"
                          strokeWidth={2.5}
                          fill="url(#feedbackFill)"
                          activeDot={{ r: 4, strokeWidth: 0 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  {data.weeklyTrends.unmapped_feedback_count > 0 && (
                    <p className="border-t border-slate-100 px-6 py-3 text-[10px] text-amber-800">
                      {formatNumber(data.weeklyTrends.unmapped_feedback_count)}{' '}
                      feedback records do not map to a calendar week.
                    </p>
                  )}
                </>
              )}
            </Panel>

            <Panel
              title="Feedback channels"
              subtitle="Share and count by source channel"
              className="xl:col-span-4"
            >
              {data.channels.channels.length === 0 ? (
                <EmptyState>No channel data is available.</EmptyState>
              ) : (
                <div className="flex flex-col items-center px-4 pb-5 pt-1 sm:flex-row sm:justify-center sm:gap-4 xl:flex-col xl:gap-0">
                  <div className="relative h-[190px] w-full max-w-[230px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.channels.channels}
                          dataKey="count"
                          nameKey="channel"
                          innerRadius={61}
                          outerRadius={83}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {data.channels.channels.map((channel, index) => (
                            <Cell
                              key={channel.channel}
                              fill={CHANNEL_COLORS[index % CHANNEL_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [
                            `${formatNumber(value)} records`,
                            name,
                          ]}
                          contentStyle={{
                            border: '1px solid #e8ebf1',
                            borderRadius: 12,
                            fontSize: 11,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[23px] font-semibold tracking-tight text-slate-800">
                        {formatNumber(data.channels.total_feedback)}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        total records
                      </span>
                    </div>
                  </div>
                  <ul className="w-full max-w-[250px] space-y-3 pb-1">
                    {data.channels.channels.map((channel, index) => (
                      <li
                        key={channel.channel}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-[11px] text-slate-600">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                CHANNEL_COLORS[index % CHANNEL_COLORS.length],
                            }}
                          />
                          <span className="truncate">{channel.channel}</span>
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-700">
                          {formatNumber(channel.count)}{' '}
                          <span className="font-normal text-slate-500">
                            ({channel.percentage}%)
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>
          </section>

          <Panel
            title="Regional feedback distribution"
            subtitle="Feedback assigned through store IDs; missing or unmatched stores remain unknown"
            action={
              <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                {formatNumber(data.regions.total_feedback)} records
              </span>
            }
          >
            {data.regions.regions.length === 0 ? (
              <EmptyState>No regional feedback data is available.</EmptyState>
            ) : (
              <div className="space-y-4 px-5 pb-6 pt-5 sm:px-6">
                {data.regions.regions.map((region, index) => {
                  const largestCount = Math.max(
                    ...data.regions.regions.map((item) => item.count),
                    1,
                  )
                  const isUnknown = region.region === 'Unknown region'
                  const color = isUnknown
                    ? '#d39a45'
                    : CHANNEL_COLORS[index % CHANNEL_COLORS.length]

                  return (
                    <div key={region.region}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2.5 text-[11px] font-medium text-slate-700">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          {region.region}
                          {isUnknown && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                              Missing store or region
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-500">
                          {formatNumber(region.count)} records ·{' '}
                          {region.percentage}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(region.count / largestCount) * 100}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>

          <Panel
            title="Feedback records"
            subtitle="Sample records from the feedback endpoint; source text is not classified here"
          >
            {data.feedback.items.length === 0 ? (
              <EmptyState>No feedback records are available.</EmptyState>
            ) : (
              <div className="overflow-x-auto pt-3">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-y border-slate-100 bg-slate-50/70 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      <th scope="col" className="px-6 py-3 font-semibold">
                        Feedback ID
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Source text
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Channel
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Store
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Rating
                      </th>
                      <th scope="col" className="px-6 py-3 font-semibold">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.feedback.items.map((item) => (
                      <tr
                        key={item.feedback_id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-6 py-3.5 text-[10px] font-semibold text-slate-500">
                          {item.feedback_id}
                        </td>
                        <td
                          className="max-w-[360px] truncate px-4 py-3.5 text-[11px] font-medium text-slate-700"
                          title={item.text}
                        >
                          {item.text || 'No text supplied'}
                        </td>
                        <td className="px-4 py-3.5 text-[11px] text-slate-500">
                          {item.channel || 'Unknown'}
                        </td>
                        <td className="px-4 py-3.5 text-[11px] text-slate-500">
                          {item.store_id || 'Unknown (no store ID)'}
                        </td>
                        <td className="px-4 py-3.5 text-[11px] text-slate-500">
                          {item.rating ?? 'Not provided'}
                        </td>
                        <td className="px-6 py-3.5 text-[10px] text-slate-500">
                          {formatTimestamp(item.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  )
}

export default Overview
