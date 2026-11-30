import { useEffect, useState, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { livePortfolioApi, type LivePortfolioData, type HoldingDetail } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, RefreshCw, Pencil, AlertCircle } from 'lucide-react'

const BROKER_LABEL: Record<string, string> = {
  zerodha: 'Zerodha',
  indmoney: 'IndMoney',
  ibkr: 'IBKR',
}

const BROKER_COLOR: Record<string, string> = {
  zerodha: 'bg-blue-50 border-blue-100',
  indmoney: 'bg-emerald-50 border-emerald-100',
  ibkr: 'bg-orange-50 border-orange-100',
}

const BROKER_BADGE: Record<string, string> = {
  zerodha: 'bg-blue-100 text-blue-700',
  indmoney: 'bg-emerald-100 text-emerald-700',
  ibkr: 'bg-orange-100 text-orange-700',
}

const TYPE_LABEL: Record<string, string> = {
  stock: 'Stock',
  mf: 'MF',
  etf: 'ETF',
}

function formatINR(val: number) {
  if (val >= 1e7) return `₹${(val / 1e7).toFixed(2)}Cr`
  if (val >= 1e5) return `₹${(val / 1e5).toFixed(2)}L`
  return formatCurrency(val)
}

function formatUSD(val: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

export default function LivePortfolio() {
  const [data, setData] = useState<LivePortfolioData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editHolding, setEditHolding] = useState<HoldingDetail | null>(null)
  const [editQty, setEditQty] = useState('')
  const [editScheme, setEditScheme] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const loadStartRef = useRef<number>(0)

  const load = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true)
    else setLoading(true)
    setError(null)
    loadStartRef.current = Date.now()
    try {
      const d = await livePortfolioApi.getData()
      setData(d)
    } catch (e) {
      setError('Failed to load portfolio. Make sure the backend is running.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleRefresh = async () => {
    await livePortfolioApi.refresh()
    load(true)
  }

  const openEdit = (h: HoldingDetail) => {
    setEditHolding(h)
    setEditQty(h.quantity > 0 ? String(h.quantity) : '')
    setEditScheme(h.mf_scheme_code || '')
  }

  const saveEdit = async () => {
    if (!editHolding) return
    setSavingEdit(true)
    try {
      await livePortfolioApi.updateHolding(
        editHolding.id,
        parseFloat(editQty) || 0,
        editScheme || undefined,
      )
      setEditHolding(null)
      load(true)
    } finally {
      setSavingEdit(false)
    }
  }

  // Group holdings by broker preserving seed order
  const holdingsByBroker = data
    ? (['zerodha', 'indmoney', 'ibkr'] as const).reduce((acc, broker) => {
        acc[broker] = data.holdings.filter(h => h.broker === broker)
        return acc
      }, {} as Record<string, HoldingDetail[]>)
    : {}

  if (loading) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-8 w-48 bg-gray-100 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-4 mb-6">
          {[0, 1].map(i => <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
        <p className="text-sm text-muted-foreground mt-4 text-center">Fetching live prices… this may take 15–30 seconds on first load.</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="flex items-center gap-2 text-destructive">
          <AlertCircle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Live Portfolio</h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time prices · all brokers in one place</p>
        </div>
        <Button
          variant="outline"
          className="gap-2"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh Prices'}
        </Button>
      </div>

      {/* Net Worth Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <Card className="bg-gradient-to-r from-violet-50 to-indigo-50 border-violet-100">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-violet-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value (INR)</p>
                <p className="text-3xl font-bold text-gray-900">{formatINR(data!.total_inr)}</p>
                {data!.usd_inr_rate && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    1 USD = ₹{data!.usd_inr_rate.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-100">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value (USD)</p>
                <p className="text-3xl font-bold text-gray-900">{formatUSD(data!.total_usd)}</p>
                {data!.gbp_inr_rate && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    1 GBP = ₹{data!.gbp_inr_rate.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Broker breakdown */}
      {data!.by_broker.length > 0 && (
        <div className="flex gap-3 mb-6 flex-wrap">
          {data!.by_broker.map(b => (
            <div key={b.broker} className={`px-4 py-2.5 rounded-lg border flex items-center gap-3 ${BROKER_COLOR[b.broker] || 'bg-gray-50 border-gray-100'}`}>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded ${BROKER_BADGE[b.broker] || 'bg-gray-100 text-gray-700'}`}>
                {BROKER_LABEL[b.broker] || b.broker}
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{formatINR(b.value_inr)}</p>
                <p className="text-xs text-muted-foreground">{formatUSD(b.value_usd)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Holdings by broker */}
      <div className="space-y-8">
        {(['zerodha', 'indmoney', 'ibkr'] as const).map(broker => {
          const holdings = holdingsByBroker[broker] || []
          if (holdings.length === 0) return null
          return (
            <div key={broker}>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-xs font-semibold px-2 py-1 rounded ${BROKER_BADGE[broker]}`}>
                  {BROKER_LABEL[broker]}
                </span>
                <span className="text-sm text-muted-foreground">
                  {holdings.filter(h => h.value_inr !== null).length} of {holdings.length} priced
                </span>
              </div>

              <div className="space-y-1.5">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-4 py-1 text-xs text-muted-foreground font-medium">
                  <span>Name</span>
                  <span className="text-right w-24">Price</span>
                  <span className="text-right w-20">Qty</span>
                  <span className="text-right w-28">Value (INR)</span>
                  <span className="text-right w-14">%</span>
                </div>

                {holdings.map(h => (
                  <Card key={h.id} className="hover:border-gray-300 transition-colors">
                    <CardContent className="p-0">
                      <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-4 py-3 items-center">
                        {/* Name + type */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-gray-900 text-sm truncate">{h.display_name}</span>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                              {TYPE_LABEL[h.holding_type] || h.holding_type}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{h.symbol.startsWith('mf:') ? 'Direct MF' : h.symbol}</p>
                        </div>

                        {/* Price */}
                        <div className="text-right w-24">
                          {h.price_native != null ? (
                            <span className="text-sm font-medium text-gray-900">
                              {h.currency === 'USD' ? `$${h.price_native.toFixed(2)}` :
                               h.currency === 'GBP' ? `£${h.price_native.toFixed(2)}` :
                               `₹${h.price_native.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </div>

                        {/* Qty + edit button */}
                        <div className="text-right w-20 flex items-center justify-end gap-1">
                          <span className="text-sm text-gray-700">
                            {h.quantity > 0 ? h.quantity.toLocaleString() : '—'}
                          </span>
                          <button
                            onClick={() => openEdit(h)}
                            className="text-muted-foreground hover:text-gray-700 ml-1"
                            title="Edit quantity"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Value INR */}
                        <div className="text-right w-28">
                          {h.value_inr != null ? (
                            <span className="text-sm font-semibold text-gray-900">{formatINR(h.value_inr)}</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {h.quantity === 0 ? 'Set qty' : '—'}
                            </span>
                          )}
                        </div>

                        {/* % */}
                        <div className="text-right w-14">
                          {h.pct_of_portfolio != null ? (
                            <span className="text-xs text-muted-foreground">{h.pct_of_portfolio}%</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Edit quantity dialog */}
      <Dialog open={!!editHolding} onOpenChange={open => { if (!open) setEditHolding(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Quantity</DialogTitle>
          </DialogHeader>
          {editHolding && (
            <div className="space-y-4 py-2">
              <p className="text-sm font-medium text-gray-700">{editHolding.display_name}</p>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  {editHolding.holding_type === 'mf' ? 'Units held' : 'Shares held'}
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={editQty}
                  onChange={e => setEditQty(e.target.value)}
                  autoFocus
                />
              </div>
              {editHolding.holding_type === 'mf' && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">AMFI Scheme Code (optional)</label>
                  <Input
                    type="text"
                    placeholder="e.g. 122639"
                    value={editScheme}
                    onChange={e => setEditScheme(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave blank to auto-search by name. Find it at mfapi.in.
                  </p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditHolding(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={savingEdit}>
              {savingEdit ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
