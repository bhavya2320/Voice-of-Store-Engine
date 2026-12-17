import { useEffect, useState } from 'react'
import {
  BriefcaseBusiness,
  CircleAlert,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  Tags,
} from 'lucide-react'
import MetricCard from '../components/MetricCard.jsx'
import Panel from '../components/Panel.jsx'
import { getTaxonomy } from '../services/api.js'

const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

function LoadingState() {
  return (
    <div role="status" aria-label="Loading issue taxonomy" className="space-y-5">
      <span className="sr-only">Loading issue taxonomy…</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-[142px] animate-pulse rounded-2xl border border-slate-200/80 bg-white"
          />
        ))}
      </div>
      <div className="h-[420px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
    </div>
  )
}

function DepartmentActionCentre() {
  const [categories, setCategories] = useState([])
  const [selectedOwner, setSelectedOwner] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTaxonomy() {
      setLoading(true)
      setError('')
      try {
        const response = await getTaxonomy(controller.signal)
        setCategories(response.categories)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load issue taxonomy.',
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadTaxonomy()
    return () => controller.abort()
  }, [retryKey])

  const ownerFunctions = [
    ...new Set(
      categories
        .map((category) => category.owner_function)
        .filter((owner) => typeof owner === 'string' && owner.length > 0),
    ),
  ].sort((left, right) => left.localeCompare(right))

  const visibleCategories = selectedOwner
    ? categories.filter((category) => category.owner_function === selectedOwner)
    : categories
  const taxonomyActionableCount = visibleCategories.filter(
    (category) => Number(category.is_actionable_category) === 1,
  ).length
  const policyFloorCount = visibleCategories.filter(
    (category) => Boolean(category.policy_severity_floor),
  ).length

  const metrics = [
    {
      label: 'Issue categories',
      value: formatNumber(visibleCategories.length),
      detail: selectedOwner
        ? `Owned in taxonomy by ${selectedOwner}`
        : 'Defined in the issue taxonomy',
      icon: Tags,
      tone: 'indigo',
    },
    {
      label: 'Actionable categories',
      value: formatNumber(taxonomyActionableCount),
      detail: 'Taxonomy category flag only; not feedback status',
      icon: ListChecks,
      tone: 'teal',
    },
    {
      label: 'Policy floors defined',
      value: formatNumber(policyFloorCount),
      detail: 'Taxonomy policy metadata; not incident severity',
      icon: ShieldCheck,
      tone: 'amber',
    },
  ]

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5268a5]">
            Store listening dashboard
          </p>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
            Department Action Centre
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Explore taxonomy ownership and policy definitions by function.
          </p>
        </div>
        {categories.length > 0 && (
          <label className="flex w-fit items-center gap-2 text-[11px] font-medium text-slate-600">
            <span>Owner function</span>
            <select
              value={selectedOwner}
              onChange={(event) => setSelectedOwner(event.target.value)}
              className="h-10 min-w-48 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50"
            >
              <option value="">All owner functions</option>
              {ownerFunctions.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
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
            Issue taxonomy could not be loaded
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
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#101b34] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </section>
      )}

      {!loading && !error && (
        <>
          <div
            role="note"
            className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5 text-[11px] leading-relaxed text-indigo-900"
          >
            <span className="mt-0.5 shrink-0 rounded-md bg-white p-1.5 text-indigo-600 shadow-sm">
              <CircleAlert size={15} aria-hidden="true" />
            </span>
            <p>
              <span className="font-semibold">Taxonomy, not task routing.</span>{' '}
              Owner functions, severity floors, and category actionability are
              definitions from the issue taxonomy. They are not operational
              assignments or statuses for individual feedback.
            </p>
          </div>

          <section
            aria-label="Taxonomy summary"
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          >
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </section>

          <Panel
            title={
              selectedOwner
                ? `${selectedOwner} issue categories`
                : 'Issue categories by owner function'
            }
            subtitle="Policy severity floor and actionability are shown as taxonomy metadata."
            action={
              <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
                {formatNumber(visibleCategories.length)} categories
              </span>
            }
          >
            {categories.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center px-6 text-center">
                <p className="text-xs text-slate-500">
                  No issue categories are available in the taxonomy.
                </p>
              </div>
            ) : visibleCategories.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center px-6 text-center">
                <p className="text-xs text-slate-500">
                  No categories are associated with this owner function.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto pt-3">
                <table className="w-full min-w-[880px] border-collapse text-left">
                  <thead>
                    <tr className="border-y border-slate-100 bg-slate-50/70 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      <th scope="col" className="px-6 py-3 font-semibold">
                        Issue category
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Owner function
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Policy severity floor
                      </th>
                      <th scope="col" className="px-6 py-3 font-semibold">
                        Actionability category
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCategories.map((category) => {
                      const isActionable =
                        Number(category.is_actionable_category) === 1
                      const floor = category.policy_severity_floor

                      return (
                        <tr
                          key={category.issue_type_id}
                          className="border-b border-slate-100 align-top last:border-0"
                        >
                          <td className="px-6 py-4">
                            <p className="text-[11px] font-semibold text-slate-700">
                              {category.issue_type || 'Unnamed category'}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {category.issue_type_id}
                            </p>
                            {category.description && (
                              <p className="mt-2 max-w-xl text-[10px] leading-relaxed text-slate-500">
                                {category.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-4 text-[11px] text-slate-600">
                            {category.owner_function || 'Not specified'}
                          </td>
                          <td className="px-4 py-4">
                            {floor ? (
                              <span
                                className={`rounded-full px-2 py-1 text-[9px] font-semibold capitalize ${
                                  floor.toLowerCase() === 'high'
                                    ? 'bg-rose-50 text-rose-700'
                                    : floor.toLowerCase() === 'medium'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {floor}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                Not defined
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-2 py-1 text-[9px] font-semibold ${
                                isActionable
                                  ? 'bg-teal-50 text-teal-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {isActionable
                                ? 'Actionable category'
                                : 'Not actionable category'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            title="Training-label counts by department"
            subtitle="Unavailable from the current API responses"
          >
            <div className="flex gap-3 px-5 pb-5 pt-4 sm:px-6">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <CircleAlert size={17} aria-hidden="true" />
              </span>
              <p className="text-[11px] leading-relaxed text-slate-600">
                The taxonomy defines category ownership, but the feedback API
                does not return per-record training labels or issue type IDs.
                Accurate supplied-label counts by owner function therefore
                cannot be calculated here.
              </p>
            </div>
          </Panel>

          <Panel
            title="Live department task routing"
            subtitle="Reserved for future integration"
          >
            <div className="m-5 flex flex-col gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 sm:m-6 sm:flex-row sm:items-start sm:p-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-500">
                <BriefcaseBusiness size={19} aria-hidden="true" />
              </span>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Live routing will be integrated after classifier labels and
                detector outputs are available. This page currently contains
                taxonomy definitions only—no assigned staff, task statuses,
                deadlines, SLAs, resolution metrics, or AI recommendations.
              </p>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}

export default DepartmentActionCentre
