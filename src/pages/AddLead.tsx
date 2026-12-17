import { BadgeCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ClientCriteria from '../components/ClientCriteria'
import LeadForm from '../components/LeadForm'
import { Card } from '../components/ui'
import { useLeads } from '../lib/crmCollections'
import { useCrmPath } from '../lib/crmMode'
import { useMe } from '../lib/team'

// Manual lead intake, with the client guidelines beside the form (below it on
// phones) so the team can judge a business as they add it.
export default function AddLead() {
  const navigate = useNavigate()
  // All leads, for the duplicate check.
  const { data: existing, add } = useLeads()
  const crmPath = useCrmPath()
  const me = useMe()

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {/* On phones the guidelines come after the form. */}
        <button
          type="button"
          onClick={() => document.getElementById('client-guidelines')?.scrollIntoView({ behavior: 'smooth' })}
          className="text-sm font-medium text-blue-600 hover:underline lg:hidden dark:text-blue-400"
        >
          Read the client guidelines
        </button>
        <Card>
          <p className="mb-5 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            <BadgeCheck size={16} aria-hidden className="shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              Added by <span className="font-semibold text-slate-900 dark:text-slate-100">{me.name}</span>, recorded with
              the lead for commission.
            </span>
          </p>
          <LeadForm
            submitLabel="Add lead"
            existing={existing}
            blockDuplicates
            onSave={async (draft, priority) => {
              await add({
                ...draft,
                value: 0,
                // Unscored leads sit in the middle until someone scores them.
                priority: priority ?? 'Medium',
                owner: me.name,
                // The database stamps the signed-in person whatever is sent;
                // these only matter in the demo, which has no database.
                addedBy: me.id,
                addedByName: me.name,
                status: 'New',
                source: 'Manual Entry',
                createdAt: new Date().toISOString(),
              })
              navigate(crmPath('/leads'))
            }}
          />
        </Card>
      </div>
      <ClientCriteria />
    </div>
  )
}
