import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  afterlifeApi,
  type AfterlifeStatus,
  type AfterlifeSettingsPatch,
  type EstatePacketPreview,
  type LegalDocument,
  type LegalDocumentCreate,
  type NotificationEntry,
} from '@/lib/api'
import {
  Heart, Shield, AlertTriangle, CheckCircle2, Clock,
  Scale, FileText, Mail, Plus, Trash2, Send, RotateCcw, Save,
} from 'lucide-react'

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

function fmtINR(val: number) {
  if (val >= 1e7) return `₹${(val / 1e7).toFixed(2)} Cr`
  if (val >= 1e5) return `₹${(val / 1e5).toFixed(2)} L`
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

const STATE_META: Record<string, { label: string; color: string; icon: any; bg: string }> = {
  healthy:   { label: 'Healthy',      color: 'text-emerald-700', bg: 'from-emerald-50 to-teal-50 border-emerald-100',   icon: CheckCircle2 },
  warning:   { label: 'Warning',      color: 'text-amber-700',   bg: 'from-amber-50 to-orange-50 border-amber-100',     icon: AlertTriangle },
  overdue:   { label: 'Overdue',      color: 'text-orange-700',  bg: 'from-orange-50 to-red-50 border-orange-100',      icon: AlertTriangle },
  triggered: { label: 'Triggered',    color: 'text-red-700',     bg: 'from-red-50 to-rose-50 border-red-100',           icon: Heart },
  disabled:  { label: 'Disabled',     color: 'text-gray-500',    bg: 'from-gray-50 to-slate-50 border-gray-200',        icon: Shield },
}

const DOC_TYPES = [
  { value: 'will', label: 'Will' },
  { value: 'insurance', label: 'Life Insurance' },
  { value: 'property', label: 'Property Deed' },
  { value: 'bank', label: 'Bank / Locker' },
  { value: 'identity', label: 'Identity / Nominee' },
  { value: 'other', label: 'Other' },
]

export default function Afterlife() {
  const [status, setStatus] = useState<AfterlifeStatus | null>(null)
  const [preview, setPreview] = useState<EstatePacketPreview | null>(null)
  const [docs, setDocs] = useState<LegalDocument[]>([])
  const [notifs, setNotifs] = useState<NotificationEntry[]>([])
  const [loading, setLoading] = useState(true)

  // settings form drafts
  const [settingsDraft, setSettingsDraft] = useState<AfterlifeSettingsPatch>({})
  const [settingsSaving, setSettingsSaving] = useState(false)

  // advisor/letter form drafts
  const [advisorDraft, setAdvisorDraft] = useState<AfterlifeSettingsPatch>({})
  const [advisorSaving, setAdvisorSaving] = useState(false)
  const [letterDraft, setLetterDraft] = useState('')
  const [letterSaving, setLetterSaving] = useState(false)

  // documents
  const [docDialogOpen, setDocDialogOpen] = useState(false)
  const [docForm, setDocForm] = useState<LegalDocumentCreate>({ name: '', doc_type: '' })

  // simulate absence
  const [simulateDays, setSimulateDays] = useState('25')

  // active preview letter index
  const [activeLetter, setActiveLetter] = useState(0)

  // active notification being viewed in modal
  const [viewingNotif, setViewingNotif] = useState<NotificationEntry | null>(null)

  const loadAll = async () => {
    const [s, p, d, n] = await Promise.all([
      afterlifeApi.getStatus(),
      afterlifeApi.getPreview(),
      afterlifeApi.listDocuments(),
      afterlifeApi.listNotifications(),
    ])
    setStatus(s)
    setPreview(p)
    setDocs(d)
    setNotifs(n)
    setSettingsDraft({
      user_full_name: s.user_full_name || '',
      check_in_interval_days: s.check_in_interval_days,
      warning_days_before: s.warning_days_before,
    })
    setAdvisorDraft({
      legal_advisor_name: s.legal_advisor_name || '',
      legal_advisor_firm: s.legal_advisor_firm || '',
      legal_advisor_email: s.legal_advisor_email || '',
      legal_advisor_phone: s.legal_advisor_phone || '',
      legal_advisor_notes: s.legal_advisor_notes || '',
    })
    setLetterDraft(s.last_letter || '')
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [])

  const toggleMode = async (newMode: 'auto' | 'manual') => {
    await afterlifeApi.updateSettings({ mode: newMode })
    loadAll()
  }

  const toggleEnabled = async () => {
    await afterlifeApi.updateSettings({ enabled: !status?.enabled })
    loadAll()
  }

  const checkin = async () => {
    await afterlifeApi.checkin()
    loadAll()
  }

  const trigger = async () => {
    if (!confirm('This will mark you as deceased and generate estate packets for all family members in your will. Proceed?')) return
    await afterlifeApi.trigger()
    loadAll()
  }

  const reset = async () => {
    await afterlifeApi.reset()
    loadAll()
  }

  const simulate = async () => {
    const n = parseInt(simulateDays) || 0
    await afterlifeApi.simulateAbsence(n)
    loadAll()
  }

  const saveSettings = async () => {
    setSettingsSaving(true)
    try {
      await afterlifeApi.updateSettings(settingsDraft)
      await loadAll()
    } finally {
      setSettingsSaving(false)
    }
  }

  const saveAdvisor = async () => {
    setAdvisorSaving(true)
    try {
      await afterlifeApi.updateSettings(advisorDraft)
      await loadAll()
    } finally {
      setAdvisorSaving(false)
    }
  }

  const saveLetter = async () => {
    setLetterSaving(true)
    try {
      await afterlifeApi.updateSettings({ last_letter: letterDraft })
      await loadAll()
    } finally {
      setLetterSaving(false)
    }
  }

  const addDoc = async () => {
    if (!docForm.name || !docForm.doc_type) return
    await afterlifeApi.createDocument(docForm)
    setDocForm({ name: '', doc_type: '' })
    setDocDialogOpen(false)
    loadAll()
  }

  const delDoc = async (id: number) => {
    await afterlifeApi.deleteDocument(id)
    loadAll()
  }

  const clearNotifs = async () => {
    if (!confirm('Clear all simulated notifications?')) return
    await afterlifeApi.clearNotifications()
    loadAll()
  }

  if (loading || !status) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="h-32 bg-gray-100 rounded-xl animate-pulse mb-4" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      </div>
    )
  }

  const meta = STATE_META[status.state] || STATE_META.disabled
  const StateIcon = meta.icon

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Heart className="w-5 h-5 text-rose-500" />
          <h1 className="text-2xl font-semibold text-gray-900">Afterlife</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          If you go silent for too long, your family receives your estate, your will, and your final guidance.
        </p>
      </div>

      {/* Status Card */}
      <Card className={`mb-6 bg-gradient-to-r ${meta.bg}`}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <StateIcon className={`w-5 h-5 ${meta.color}`} />
                <span className={`text-sm font-semibold uppercase tracking-wide ${meta.color}`}>
                  {meta.label}
                </span>
                <Badge variant="secondary" className="text-xs">
                  {status.mode === 'auto' ? 'Auto mode' : 'Manual mode'}
                </Badge>
              </div>

              {status.triggered ? (
                <>
                  <p className="text-3xl font-bold text-gray-900">Estate packets have been sent</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Triggered on {status.triggered_at ? fmtDate(status.triggered_at) : '—'}. Click Reset if this was a mistake.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-gray-900">
                    {status.days_remaining >= 0
                      ? `${status.days_remaining} day${status.days_remaining === 1 ? '' : 's'} remaining`
                      : `Overdue by ${Math.abs(status.days_remaining)} day${Math.abs(status.days_remaining) === 1 ? '' : 's'}`}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Last check-in: {fmtDate(status.last_checkin_at)} · Next trigger: {fmtDate(status.next_trigger_at)}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {status.triggered ? (
                <Button onClick={reset} className="gap-2">
                  <RotateCcw className="w-4 h-4" /> Reset / I'm Back
                </Button>
              ) : (
                <>
                  <Button onClick={checkin} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                    <CheckCircle2 className="w-4 h-4" /> I'm Alive
                  </Button>
                  <Button variant="outline" onClick={trigger} className="gap-2">
                    <Send className="w-4 h-4" /> Trigger Now
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mode + Enable toggles */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">System Mode</h3>
              <p className="text-xs text-muted-foreground">
                Auto: trigger fires automatically if you miss check-in · Manual: trigger only on your explicit action
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={status.mode === 'auto' ? 'default' : 'outline'}
                onClick={() => toggleMode('auto')}
              >
                Auto
              </Button>
              <Button
                size="sm"
                variant={status.mode === 'manual' ? 'default' : 'outline'}
                onClick={() => toggleMode('manual')}
              >
                Manual
              </Button>
              <div className="w-px h-6 bg-gray-200 mx-2" />
              <Button
                size="sm"
                variant={status.enabled ? 'default' : 'outline'}
                onClick={toggleEnabled}
              >
                {status.enabled ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Check-in Settings */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Check-in Settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Your Full Name</Label>
              <Input
                placeholder="e.g. Madhav Dhruve"
                value={settingsDraft.user_full_name || ''}
                onChange={e => setSettingsDraft(d => ({ ...d, user_full_name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Check-in Interval (days)</Label>
              <Input
                type="number"
                min="1"
                value={settingsDraft.check_in_interval_days || 30}
                onChange={e => setSettingsDraft(d => ({ ...d, check_in_interval_days: parseInt(e.target.value) || 30 }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Warning Window (days before)</Label>
              <Input
                type="number"
                min="0"
                value={settingsDraft.warning_days_before || 7}
                onChange={e => setSettingsDraft(d => ({ ...d, warning_days_before: parseInt(e.target.value) || 7 }))}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={saveSettings} disabled={settingsSaving} size="sm" className="gap-2">
              <Save className="w-4 h-4" /> {settingsSaving ? 'Saving…' : 'Save Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Legal Advisor */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Scale className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-gray-900">Legal Advisor</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                placeholder="e.g. Adv. Ramesh Mehta"
                value={advisorDraft.legal_advisor_name || ''}
                onChange={e => setAdvisorDraft(d => ({ ...d, legal_advisor_name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Firm</Label>
              <Input
                placeholder="e.g. Mehta & Associates"
                value={advisorDraft.legal_advisor_firm || ''}
                onChange={e => setAdvisorDraft(d => ({ ...d, legal_advisor_firm: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                placeholder="advisor@firm.com"
                value={advisorDraft.legal_advisor_email || ''}
                onChange={e => setAdvisorDraft(d => ({ ...d, legal_advisor_email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input
                placeholder="+91 ..."
                value={advisorDraft.legal_advisor_phone || ''}
                onChange={e => setAdvisorDraft(d => ({ ...d, legal_advisor_phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="Office location, preferred contact hours, etc."
                rows={2}
                value={advisorDraft.legal_advisor_notes || ''}
                onChange={e => setAdvisorDraft(d => ({ ...d, legal_advisor_notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={saveAdvisor} disabled={advisorSaving} size="sm" className="gap-2">
              <Save className="w-4 h-4" /> {advisorSaving ? 'Saving…' : 'Save Advisor'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Last Letter */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Mail className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-semibold text-gray-900">Your Last Letter</h3>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            A personal message included in every estate packet. Write what you'd want your family to hear if you're gone.
          </p>
          <Textarea
            rows={6}
            placeholder="To my family — ..."
            value={letterDraft}
            onChange={e => setLetterDraft(e.target.value)}
          />
          <div className="mt-4 flex justify-end">
            <Button onClick={saveLetter} disabled={letterSaving} size="sm" className="gap-2">
              <Save className="w-4 h-4" /> {letterSaving ? 'Saving…' : 'Save Letter'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Legal Documents */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-gray-900">Legal Documents</h3>
              <Badge variant="secondary" className="text-xs">{docs.length}</Badge>
            </div>
            <Dialog open={docDialogOpen} onOpenChange={setDocDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-2">
                  <Plus className="w-4 h-4" /> Add Document
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Legal Document</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label>Document Name</Label>
                    <Input
                      placeholder="e.g. Registered Will — 2024"
                      value={docForm.name}
                      onChange={e => setDocForm(f => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <Select
                      value={docForm.doc_type}
                      onValueChange={v => setDocForm(f => ({ ...f, doc_type: v }))}
                    >
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        {DOC_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Storage Location</Label>
                    <Input
                      placeholder="e.g. Google Drive / Home Safe / Bank Locker"
                      value={docForm.storage_location || ''}
                      onChange={e => setDocForm(f => ({ ...f, storage_location: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Link (optional)</Label>
                    <Input
                      placeholder="https://..."
                      value={docForm.link_url || ''}
                      onChange={e => setDocForm(f => ({ ...f, link_url: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Access Notes</Label>
                    <Textarea
                      rows={2}
                      placeholder="e.g. Password is in sealed envelope with spouse"
                      value={docForm.access_notes || ''}
                      onChange={e => setDocForm(f => ({ ...f, access_notes: e.target.value }))}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDocDialogOpen(false)}>Cancel</Button>
                  <Button onClick={addDoc}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {docs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No documents added. Add your will, insurance policies, property deeds, etc.
            </p>
          ) : (
            <div className="space-y-2">
              {docs.map(d => (
                <div key={d.id} className="flex items-start justify-between p-3 border border-gray-100 rounded-lg hover:border-gray-200">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-gray-900">{d.name}</span>
                      <Badge variant="secondary" className="text-xs">{DOC_TYPES.find(t => t.value === d.doc_type)?.label || d.doc_type}</Badge>
                    </div>
                    {d.storage_location && <p className="text-xs text-muted-foreground mt-0.5">📁 {d.storage_location}</p>}
                    {d.link_url && <p className="text-xs text-blue-600 mt-0.5 truncate">🔗 {d.link_url}</p>}
                    {d.access_notes && <p className="text-xs text-muted-foreground mt-0.5">{d.access_notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => delDoc(d.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview */}
      {preview && (
        <Card className="mb-6">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Estate Packet Preview</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total estate: <span className="font-semibold">{fmtINR(preview.total_estate_inr)}</span> (${preview.total_estate_usd.toLocaleString('en-US', { maximumFractionDigits: 0 })})
                  {preview.unassigned_percentage > 0 && (
                    <span className="text-amber-700 ml-2">⚠ {preview.unassigned_percentage}% unassigned in will</span>
                  )}
                </p>
              </div>
            </div>

            {preview.letters.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No will entries found. Go to Will & Estate to configure beneficiaries.
              </p>
            ) : (
              <>
                {/* Family member selector pills */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {preview.letters.map((l, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveLetter(i)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        i === activeLetter
                          ? 'bg-violet-50 border-violet-200 text-violet-700'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {l.recipient_name} · {l.percentage}% · {fmtINR(l.amount_inr)}
                    </button>
                  ))}
                </div>

                {/* Letter preview */}
                {preview.letters[activeLetter] && (
                  <div className="border border-gray-200 rounded-lg bg-gray-50 p-4">
                    <div className="mb-3 pb-3 border-b border-gray-200">
                      <p className="text-xs text-muted-foreground">To: {preview.letters[activeLetter].recipient_email || '(no email)'}</p>
                      <p className="text-sm font-semibold text-gray-900 mt-1">{preview.letters[activeLetter].subject}</p>
                    </div>
                    <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                      {preview.letters[activeLetter].body}
                    </pre>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Notification Log */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-600" />
              <h3 className="text-sm font-semibold text-gray-900">Notification Log</h3>
              <Badge variant="secondary" className="text-xs">{notifs.length}</Badge>
            </div>
            {notifs.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearNotifs} className="text-muted-foreground">
                Clear log
              </Button>
            )}
          </div>

          {notifs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No notifications yet. Trigger (manual or automatic) will populate this log.
            </p>
          ) : (
            <div className="space-y-2">
              {notifs.map(n => (
                <button
                  key={n.id}
                  onClick={() => setViewingNotif(n)}
                  className="w-full flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:border-gray-200 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-gray-900">{n.recipient_name}</span>
                      <Badge variant="secondary" className="text-xs">{n.notification_type}</Badge>
                      <Badge variant="outline" className="text-xs text-emerald-700">{n.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.subject}</p>
                  </div>
                  <span className="text-xs text-muted-foreground ml-3 shrink-0">{fmtDate(n.created_at)}</span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Demo / test controls */}
      <Card className="mb-6 bg-amber-50/50 border-amber-100">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-amber-700" />
            <h3 className="text-sm font-semibold text-amber-900">Demo Controls</h3>
          </div>
          <p className="text-xs text-amber-800 mb-3">
            Backdate your last check-in to simulate different states. In auto mode, overdue values will auto-trigger on next status fetch.
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <Label className="text-sm">Backdate by</Label>
            <Input
              type="number"
              className="w-24"
              value={simulateDays}
              onChange={e => setSimulateDays(e.target.value)}
            />
            <Label className="text-sm">days</Label>
            <Button size="sm" variant="outline" onClick={simulate}>Apply</Button>
          </div>
        </CardContent>
      </Card>

      {/* Notification body viewer */}
      <Dialog open={!!viewingNotif} onOpenChange={o => { if (!o) setViewingNotif(null) }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">{viewingNotif?.subject}</DialogTitle>
          </DialogHeader>
          {viewingNotif && (
            <>
              <div className="text-xs text-muted-foreground border-b border-gray-100 pb-2">
                To: {viewingNotif.recipient_name} &lt;{viewingNotif.recipient_email || 'no email'}&gt; · {fmtDate(viewingNotif.created_at)}
              </div>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed mt-2">
                {viewingNotif.body}
              </pre>
            </>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingNotif(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
