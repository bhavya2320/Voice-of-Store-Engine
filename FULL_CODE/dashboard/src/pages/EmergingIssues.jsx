import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  MapPin,
  ShieldAlert,
} from 'lucide-react'
import Panel from '../components/Panel.jsx'
import { getIncidents, getTaxonomy } from '../services/api.js'

const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

function LoadingState() {
  return (
    <div role="status" aria-label="Loading incident reference data">
      <span className="sr-only">Loading incident reference data…</span>
      <div className="h-[370px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
    </div>
  )
}

function IncidentField({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {Icon && <Icon size={13} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="mt-2 break-words text-sm font-semibold text-slate-800">
        {value || 'Not supplied'}
      </dd>
    </div>
  )
}

function EmergingIssues() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadIssueData() {
      setLoading(true)
      setError('')
      try {
        const [incidentsResponse, taxonomyResponse] = await Promise.all([
          getIncidents(controller.signal),
          getTaxonomy(controller.signal),
        ])
        setData({
          incidents: incidentsResponse.incidents,
          taxonomy: taxonomyResponse.categories,
        })
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load supplied incident data.',
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadIssueData()
    return () => controller.abort()
  }, [retryKey])

  const taxonomyById = Object.fromEntries(
    (data?.taxonomy ?? []).map((category) => [
      category.issue_type_id,
      category,
    ]),
  )
  const incidents = data?.incidents ?? []

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5268a5]">
            Store listening dashboard
          </p>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
            Emerging Issues
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Supplied incident references, kept separate from detector output.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
          <span className="size-1.5 rounded-full bg-amber-500" />
          Training/reference data · not live alerts
        </span>
      </div>

      <div
        role="note"
        className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5 text-[11px] leading-relaxed text-indigo-900"
      >
        <span className="mt-0.5 shrink-0 rounded-md bg-white p-1.5 text-indigo-600 shadow-sm">
          <ShieldAlert size={15} aria-hidden="true" />
        </span>
        <p>
          <span className="font-semibold">Reference records only.</span> The
          incident endpoint supplies training/reference data; it does not
          report current detector-generated alerts. No confidence scores,
          evidence IDs, trends, or store risk levels are inferred.
        </p>
      </div>

      {loading && <LoadingState />}

      {!loading && error && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-rose-900">
            Incident data could not be loaded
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
          <Panel
            title="Supplied incident references"
            subtitle="Records from the provided emerging-incidents training data"
            action={
              <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                {formatNumber(incidents.length)}{' '}
                {incidents.length === 1 ? 'record' : 'records'}
              </span>
            }
          >
            {incidents.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center px-6 text-center">
                <p className="text-xs text-slate-500">
                  No supplied incident reference records are available.
                </p>
              </div>
            ) : (
              <div className="space-y-4 px-5 pb-6 pt-4 sm:px-6">
                {incidents.map((incident) => {
                  const category =
                    taxonomyById[incident.issue_type_id] ?? incident.taxonomy
                  const store = incident.store_details

                  return (
                    <article
                      key={incident.incident_id}
                      className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
                    >
                      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div>
                          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                            Incident reference
                          </p>
                          <h3 className="mt-1 font-mono text-sm font-semibold text-slate-800">
                            {incident.incident_id || 'Unknown'}
                          </h3>
                        </div>
                        <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[9px] font-semibold text-amber-800">
                          Supplied training/reference record
                        </span>
                      </div>

                      <div className="space-y-5 p-4 sm:p-5">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <IncidentField
                            label="Affected store IDs"
                            value={incident.store_ids}
                            icon={MapPin}
                          />
                          <IncidentField
                            label="Onset week"
                            value={incident.onset_week_start}
                            icon={CalendarDays}
                          />
                          <IncidentField
                            label="Detection week (reference)"
                            value={incident.naive_detect_week_start}
                            icon={Clock3}
                          />
                          <IncidentField
                            label="Last observed week"
                            value={incident.last_week_start}
                            icon={CalendarDays}
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                              Issue type
                            </p>
                            <p className="mt-2 text-sm font-semibold text-slate-800">
                              {category?.issue_type ||
                                incident.issue_type_id ||
                                'Not supplied'}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              Category ID: {incident.issue_type_id || 'Unknown'}
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                              Owner function
                            </p>
                            <p className="mt-2 text-sm font-semibold text-slate-800">
                              {category?.owner_function || 'Not supplied'}
                            </p>
                          </div>
                        </div>

                        {store && (
                          <div className="flex flex-col gap-1 border-t border-slate-100 pt-4 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                            <span className="font-medium text-slate-700">
                              {store.store_name || store.store_id}
                            </span>
                            <span>
                              {[store.city, store.state, store.region]
                                .filter(Boolean)
                                .join(', ') || 'Store location not supplied'}
                            </span>
                          </div>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </Panel>

          <Panel
            title="Detector-generated emerging flags"
            subtitle="Future integration: NR’s R5_emerging_flags.csv"
          >
            <div className="m-5 flex flex-col gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 sm:m-6 sm:flex-row sm:items-start sm:p-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-500">
                <AlertCircle size={19} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  No detector-generated emerging flags are available yet.
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  The current API exposes only supplied training/reference
                  incidents. NR’s <code>R5_emerging_flags.csv</code> is not
                  present in the detector folder or connected to this page.
                  This section is reserved for that future integration; no
                  flags are simulated.
                </p>
              </div>
              <span className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                Not connected
              </span>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}

export default EmergingIssues
