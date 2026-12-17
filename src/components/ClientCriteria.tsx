import { beforeYouAdd, extraSigns, industryGroups, MAX_SCORE, offer, scoreBands, scoredCriteria, skipIf } from '../data/clientCriteria'

const heading = 'text-xs font-semibold uppercase tracking-wide text-slate-400'
const subheading = 'mb-2 text-sm font-medium text-slate-900 dark:text-slate-100'

/** The client guidelines beside the Add Lead form: reading material, nothing to fill in. */
export default function ClientCriteria() {
  return (
    <section
      aria-labelledby="client-guidelines"
      className="rounded-xl border border-slate-200 bg-white p-6 text-sm leading-relaxed dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 id="client-guidelines" className="text-base font-semibold text-slate-900 dark:text-slate-100">
        Client guidelines
      </h2>
      <p className="mt-1 max-w-[70ch] text-slate-600 dark:text-slate-300">
        {offer} A good lead is a business where that would clearly help.
      </p>

      <div className="mt-6 space-y-8">
        <div>
          <h3 className={heading}>What makes a strong lead</h3>
          <p className="mb-3 mt-1 text-slate-500 dark:text-slate-400">
            Add up the points that apply, out of {MAX_SCORE}, to choose the priority.
          </p>
          {scoredCriteria.map((group, i) => (
            <div key={group.group} className={i > 0 ? 'mt-6' : ''}>
              <h4 className={subheading}>{group.group}</h4>
              <ul className="space-y-2">
                {group.items.map((c) => (
                  <li key={c.key} className="flex gap-3">
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      +{c.points}
                    </span>
                    <span>
                      <span className="text-slate-800 dark:text-slate-100">{c.label}.</span>{' '}
                      <span className="text-slate-500 dark:text-slate-400">{c.hint}.</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            {scoreBands.map((band) => (
              <div key={band.label} className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-slate-800">
                <dt className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">{band.label}</dt>
                <dd className="text-slate-500 dark:text-slate-400">{band.priority} priority</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h3 className={heading}>Other strong signs</h3>
          <p className="mb-3 mt-1 text-slate-500 dark:text-slate-400">No points, but worth mentioning when you reach out.</p>
          {extraSigns.map((group, i) => (
            <div key={group.group} className={i > 0 ? 'mt-6' : ''}>
              <h4 className={subheading}>{group.group}</h4>
              <ul className="list-disc space-y-1 pl-5 text-slate-700 marker:text-blue-400 dark:text-slate-200">
                {group.items.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div>
          <h3 className={`${heading} mb-3`}>Industries we target</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {industryGroups.map((group) => (
              <div key={group.sector}>
                <h4 className={subheading}>{group.sector}</h4>
                <ul className="space-y-0.5 text-slate-700 dark:text-slate-200">
                  {group.industries.map((industry) => (
                    <li key={industry.name}>
                      {industry.name}
                      {industry.highValue && (
                        <span className="ml-1.5 whitespace-nowrap text-xs font-medium text-emerald-600 dark:text-emerald-400">High value</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className={`${heading} mb-3`}>Skip the business if</h3>
            <ul className="list-disc space-y-1 pl-5 text-slate-700 marker:text-rose-400 dark:text-slate-200">
              {skipIf.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={`${heading} mb-3`}>Before you add</h3>
            <ul className="list-disc space-y-1 pl-5 text-slate-700 marker:text-slate-300 dark:text-slate-200">
              {beforeYouAdd.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
