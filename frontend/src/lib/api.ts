const BASE_URL = '/api'

// Types
export interface Asset {
  id: number
  name: string
  asset_type: string
  value: number
  currency: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface AssetCreate {
  name: string
  asset_type: string
  value: number
  currency?: string
  description?: string
}

export interface AssetUpdate {
  name?: string
  asset_type?: string
  value?: number
  currency?: string
  description?: string
}

export interface PortfolioSummary {
  total_value: number
  by_type: Record<string, number>
  asset_count: number
}

export interface FamilyMember {
  id: number
  name: string
  relationship: string
  email: string | null
  phone: string | null
  notes: string | null
  created_at: string
}

export interface FamilyMemberCreate {
  name: string
  relationship: string
  email?: string
  phone?: string
  notes?: string
}

export interface WillEntry {
  id: number
  family_member_id: number
  family_member_name: string
  percentage: number
  notes: string | null
  created_at: string
}

export interface WillEntryCreate {
  family_member_id: number
  percentage: number
  notes?: string
}

export interface EstateSimulationMember {
  name: string
  relationship: string
  percentage: number
  amount_inr: number
}

export interface EstateSimulation {
  total_value: number
  per_member: EstateSimulationMember[]
}

// Live Portfolio types
export interface HoldingDetail {
  id: number
  display_name: string
  symbol: string
  holding_type: string
  broker: string
  quantity: number
  currency: string
  mf_scheme_code: string | null
  price_native: number | null
  price_inr: number | null
  value_inr: number | null
  value_usd: number | null
  pct_of_portfolio: number | null
}

export interface BrokerSummary {
  broker: string
  value_inr: number
  value_usd: number
  holding_count: number
}

export interface LivePortfolioData {
  total_inr: number
  total_usd: number
  usd_inr_rate: number | null
  gbp_inr_rate: number | null
  holdings: HoldingDetail[]
  by_broker: BrokerSummary[]
}

// Portfolio API
export const portfolioApi = {
  listAssets: async (): Promise<Asset[]> => {
    const res = await fetch(`${BASE_URL}/portfolio/assets`)
    if (!res.ok) throw new Error('Failed to fetch assets')
    return res.json()
  },

  createAsset: async (asset: AssetCreate): Promise<Asset> => {
    const res = await fetch(`${BASE_URL}/portfolio/assets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(asset),
    })
    if (!res.ok) throw new Error('Failed to create asset')
    return res.json()
  },

  updateAsset: async (id: number, asset: AssetUpdate): Promise<Asset> => {
    const res = await fetch(`${BASE_URL}/portfolio/assets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(asset),
    })
    if (!res.ok) throw new Error('Failed to update asset')
    return res.json()
  },

  deleteAsset: async (id: number): Promise<void> => {
    const res = await fetch(`${BASE_URL}/portfolio/assets/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete asset')
  },

  getSummary: async (): Promise<PortfolioSummary> => {
    const res = await fetch(`${BASE_URL}/portfolio/summary`)
    if (!res.ok) throw new Error('Failed to fetch summary')
    return res.json()
  },
}

// Family API
export const familyApi = {
  listMembers: async (): Promise<FamilyMember[]> => {
    const res = await fetch(`${BASE_URL}/family`)
    if (!res.ok) throw new Error('Failed to fetch family members')
    return res.json()
  },

  createMember: async (member: FamilyMemberCreate): Promise<FamilyMember> => {
    const res = await fetch(`${BASE_URL}/family`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member),
    })
    if (!res.ok) throw new Error('Failed to create family member')
    return res.json()
  },

  deleteMember: async (id: number): Promise<void> => {
    const res = await fetch(`${BASE_URL}/family/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete family member')
  },
}

// Will API
export const willApi = {
  listEntries: async (): Promise<WillEntry[]> => {
    const res = await fetch(`${BASE_URL}/will`)
    if (!res.ok) throw new Error('Failed to fetch will entries')
    return res.json()
  },

  upsertEntry: async (entry: WillEntryCreate): Promise<WillEntry> => {
    const res = await fetch(`${BASE_URL}/will`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    })
    if (!res.ok) throw new Error('Failed to save will entry')
    return res.json()
  },

  deleteEntry: async (id: number): Promise<void> => {
    const res = await fetch(`${BASE_URL}/will/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete will entry')
  },

  simulate: async (): Promise<EstateSimulation> => {
    const res = await fetch(`${BASE_URL}/will/simulate`)
    if (!res.ok) throw new Error('Failed to simulate estate')
    return res.json()
  },
}

// Afterlife types
export interface AfterlifeStatus {
  enabled: boolean
  mode: 'auto' | 'manual'
  triggered: boolean
  triggered_at: string | null
  last_checkin_at: string
  check_in_interval_days: number
  warning_days_before: number
  days_since_checkin: number
  days_remaining: number
  next_trigger_at: string
  state: 'healthy' | 'warning' | 'overdue' | 'triggered' | 'disabled'
  user_full_name: string | null
  legal_advisor_name: string | null
  legal_advisor_firm: string | null
  legal_advisor_email: string | null
  legal_advisor_phone: string | null
  legal_advisor_notes: string | null
  last_letter: string | null
}

export interface AfterlifeSettingsPatch {
  enabled?: boolean
  mode?: 'auto' | 'manual'
  check_in_interval_days?: number
  warning_days_before?: number
  legal_advisor_name?: string
  legal_advisor_firm?: string
  legal_advisor_email?: string
  legal_advisor_phone?: string
  legal_advisor_notes?: string
  last_letter?: string
  user_full_name?: string
}

export interface LegalDocument {
  id: number
  name: string
  doc_type: string
  storage_location: string | null
  access_notes: string | null
  link_url: string | null
  created_at: string
}

export interface LegalDocumentCreate {
  name: string
  doc_type: string
  storage_location?: string
  access_notes?: string
  link_url?: string
}

export interface EstatePacketLetter {
  recipient_name: string
  recipient_relationship: string
  recipient_email: string | null
  percentage: number
  amount_inr: number
  subject: string
  body: string
}

export interface EstatePacketPreview {
  total_estate_inr: number
  total_estate_usd: number
  letters: EstatePacketLetter[]
  unassigned_percentage: number
}

export interface NotificationEntry {
  id: number
  recipient_name: string
  recipient_email: string | null
  notification_type: string
  subject: string
  body: string
  status: string
  created_at: string
}

// Live Portfolio API
export const livePortfolioApi = {
  getData: async (): Promise<LivePortfolioData> => {
    const res = await fetch(`${BASE_URL}/live-portfolio`)
    if (!res.ok) throw new Error('Failed to fetch live portfolio')
    return res.json()
  },

  updateHolding: async (id: number, quantity: number, mf_scheme_code?: string): Promise<void> => {
    const res = await fetch(`${BASE_URL}/live-portfolio/holdings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity, mf_scheme_code }),
    })
    if (!res.ok) throw new Error('Failed to update holding')
  },

  refresh: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/live-portfolio/refresh`, { method: 'POST' })
    if (!res.ok) throw new Error('Failed to refresh prices')
  },
}

// Afterlife API
export const afterlifeApi = {
  getStatus: async (): Promise<AfterlifeStatus> => {
    const res = await fetch(`${BASE_URL}/afterlife/status`)
    if (!res.ok) throw new Error('Failed to fetch afterlife status')
    return res.json()
  },

  updateSettings: async (patch: AfterlifeSettingsPatch): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (!res.ok) throw new Error('Failed to update settings')
  },

  checkin: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/checkin`, { method: 'POST' })
    if (!res.ok) throw new Error('Check-in failed')
  },

  trigger: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/trigger`, { method: 'POST' })
    if (!res.ok) throw new Error('Trigger failed')
  },

  reset: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/reset`, { method: 'POST' })
    if (!res.ok) throw new Error('Reset failed')
  },

  simulateAbsence: async (days: number): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/simulate-absence?days=${days}`, { method: 'POST' })
    if (!res.ok) throw new Error('Simulate failed')
  },

  getPreview: async (): Promise<EstatePacketPreview> => {
    const res = await fetch(`${BASE_URL}/afterlife/preview`)
    if (!res.ok) throw new Error('Failed to fetch preview')
    return res.json()
  },

  listDocuments: async (): Promise<LegalDocument[]> => {
    const res = await fetch(`${BASE_URL}/afterlife/documents`)
    if (!res.ok) throw new Error('Failed to list documents')
    return res.json()
  },

  createDocument: async (doc: LegalDocumentCreate): Promise<LegalDocument> => {
    const res = await fetch(`${BASE_URL}/afterlife/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    })
    if (!res.ok) throw new Error('Failed to create document')
    return res.json()
  },

  deleteDocument: async (id: number): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/documents/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete document')
  },

  listNotifications: async (): Promise<NotificationEntry[]> => {
    const res = await fetch(`${BASE_URL}/afterlife/notifications`)
    if (!res.ok) throw new Error('Failed to list notifications')
    return res.json()
  },

  clearNotifications: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/afterlife/notifications`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to clear notifications')
  },
}
