import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  familyApi,
  willApi,
  type FamilyMember,
  type WillEntry,
  type EstateSimulation,
} from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { FileText, Play, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react'

const REL_LABEL: Record<string, string> = {
  spouse: 'Spouse',
  child: 'Child',
  parent: 'Parent',
  sibling: 'Sibling',
  other: 'Other',
}

const REL_BADGE: Record<string, string> = {
  spouse: 'purple',
  child: 'success',
  parent: 'info',
  sibling: 'warning',
  other: 'secondary',
}

export default function Will() {
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [entries, setEntries] = useState<WillEntry[]>([])
  const [simulation, setSimulation] = useState<EstateSimulation | null>(null)
  const [loading, setLoading] = useState(true)
  const [simLoading, setSimLoading] = useState(false)

  // Form state for new entry
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [percentage, setPercentage] = useState('')

  const totalAllocated = entries.reduce((sum, e) => sum + e.percentage, 0)
  const remaining = 100 - totalAllocated

  const loadData = async () => {
    try {
      const [memberList, entryList] = await Promise.all([
        familyApi.listMembers(),
        willApi.listEntries(),
      ])
      setMembers(memberList)
      setEntries(entryList)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const availableMembers = members.filter(
    m => !entries.find(e => e.family_member_id === m.id)
  )

  const handleAddEntry = async () => {
    if (!selectedMemberId || !percentage) return
    const pct = parseFloat(percentage)
    if (isNaN(pct) || pct <= 0 || pct > remaining) return

    await willApi.upsertEntry({
      family_member_id: parseInt(selectedMemberId),
      percentage: pct,
    })
    setSelectedMemberId('')
    setPercentage('')
    loadData()
  }

  const handleUpdatePercentage = async (entry: WillEntry, newPct: string) => {
    const pct = parseFloat(newPct)
    if (isNaN(pct) || pct <= 0) return
    await willApi.upsertEntry({
      family_member_id: entry.family_member_id,
      percentage: pct,
    })
    loadData()
  }

  const handleDelete = async (id: number) => {
    await willApi.deleteEntry(id)
    setSimulation(null)
    loadData()
  }

  const handleSimulate = async () => {
    setSimLoading(true)
    try {
      setSimulation(await willApi.simulate())
    } finally {
      setSimLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-64 bg-gray-200 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Will & Estate</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure how your estate should be distributed</p>
      </div>

      {/* Allocation Summary */}
      <div className="mb-6 p-4 rounded-xl border flex items-center gap-3 bg-white">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Total Allocated</span>
            <span className={`text-sm font-semibold ${totalAllocated > 100 ? 'text-red-600' : totalAllocated === 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
              {totalAllocated.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${totalAllocated > 100 ? 'bg-red-500' : totalAllocated === 100 ? 'bg-emerald-500' : 'bg-violet-500'}`}
              style={{ width: `${Math.min(totalAllocated, 100)}%` }}
            />
          </div>
        </div>
        <div className="ml-4">
          {totalAllocated === 100 ? (
            <div className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">Complete</span>
            </div>
          ) : totalAllocated > 100 ? (
            <div className="flex items-center gap-1.5 text-red-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Over 100%</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">{remaining.toFixed(1)}% left</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Will Configuration */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Will Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              {entries.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No beneficiaries added</p>
                </div>
              ) : (
                <div className="space-y-3 mb-4">
                  {entries.map(entry => (
                    <div key={entry.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-gray-900 truncate">
                            {entry.family_member_name}
                          </span>
                          <Badge
                            variant={REL_BADGE[members.find(m => m.id === entry.family_member_id)?.relationship || ''] as never || 'secondary'}
                            className="text-xs shrink-0"
                          >
                            {REL_LABEL[members.find(m => m.id === entry.family_member_id)?.relationship || ''] || ''}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          className="w-20 h-8 text-sm text-right"
                          defaultValue={entry.percentage}
                          onBlur={e => handleUpdatePercentage(entry, e.target.value)}
                          min="0"
                          max="100"
                          step="0.1"
                        />
                        <span className="text-sm text-muted-foreground">%</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(entry.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add entry */}
              {members.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-2">
                  Add family members first to configure will
                </p>
              ) : availableMembers.length > 0 ? (
                <div className="flex gap-2">
                  <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select member" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMembers.map(m => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    className="w-24"
                    placeholder="%"
                    value={percentage}
                    onChange={e => setPercentage(e.target.value)}
                    min="0"
                    max={remaining}
                    step="0.1"
                  />
                  <Button onClick={handleAddEntry} disabled={!selectedMemberId || !percentage}>
                    Add
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">
                  All family members have been added
                </p>
              )}
            </CardContent>
          </Card>

          {/* Simulate Button */}
          <Button
            className="w-full gap-2"
            variant="outline"
            onClick={handleSimulate}
            disabled={entries.length === 0 || simLoading}
          >
            <Play className="w-4 h-4" />
            {simLoading ? 'Simulating...' : 'Run Estate Simulation'}
          </Button>
        </div>

        {/* Simulation Results */}
        <div className="lg:col-span-2">
          <Card className="sticky top-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Estate Simulation</CardTitle>
            </CardHeader>
            <CardContent>
              {simulation ? (
                <div className="space-y-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Total Estate</p>
                    <p className="text-xl font-bold text-gray-900 mt-0.5">
                      {formatCurrency(simulation.total_value)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {simulation.per_member.map((m, i) => (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-1">
                          <div>
                            <span className="text-sm font-medium text-gray-900">{m.name}</span>
                            <span className="text-xs text-muted-foreground ml-1.5">
                              {REL_LABEL[m.relationship] || m.relationship}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-gray-900">
                              {formatCurrency(m.amount_inr)}
                            </div>
                            <div className="text-xs text-muted-foreground">{m.percentage}%</div>
                          </div>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-violet-400 rounded-full"
                            style={{ width: `${m.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Play className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Configure your will and run the simulation to see estate distribution
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
