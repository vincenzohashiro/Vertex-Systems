import { useNavigate } from 'react-router-dom'
import { RecordForm, type Field } from '../components/RecordDialog'
import { Card } from '../components/ui'
import type { LeadPriority } from '../data/types'
import { useLeads } from '../lib/crmCollections'
import { useCrmPath } from '../lib/crmMode'
import { leadFields, leadToValues, valuesToLead } from '../lib/leadFields'
import { useMe, useTeamNames } from '../lib/team'

// Manual lead intake: fill this in for a business worth reaching out to, and
// it shows up on the Leads page for outreach.
export default function AddLead() {
  const navigate = useNavigate()
  const { add } = useLeads()
  const crmPath = useCrmPath()
  const me = useMe()
  const team = useTeamNames()

  const fields: Field[] = [
    ...leadFields,
    { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'], half: true },
    {
      name: 'owner',
      label: 'Owner',
      type: 'select',
      options: [{ value: '', label: 'Unassigned' }, ...new Set([...team, me.name].filter(Boolean))],
      half: true,
    },
  ]

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Found a business worth reaching out to? Add it here and it appears on the Leads page for outreach.
      </p>
      <Card>
        <RecordForm
          fields={fields}
          initial={{ ...leadToValues(), priority: 'Medium', owner: me.name }}
          submitLabel="Add lead"
          onSave={async (v) => {
            await add({
              ...valuesToLead(v),
              priority: v.priority as LeadPriority,
              owner: v.owner,
              status: 'New',
              source: 'Manual Entry',
              createdAt: new Date().toISOString(),
            })
            navigate(crmPath('/leads'))
          }}
        />
      </Card>
    </div>
  )
}
