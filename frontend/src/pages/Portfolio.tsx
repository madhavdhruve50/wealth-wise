import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { portfolioApi, type Asset, type AssetCreate } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Plus, Trash2, TrendingUp } from 'lucide-react'

const ASSET_TYPES = [
  { value: 'bank', label: 'Bank / FD / Savings' },
  { value: 'stocks', label: 'Stocks / Equity' },
  { value: 'mutual_funds', label: 'Mutual Funds' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'gold', label: 'Gold / Jewellery' },
  { value: 'crypto', label: 'Cryptocurrency' },
  { value: 'other', label: 'Other' },
]

const TYPE_BADGE: Record<string, string> = {
  bank: 'info',
  stocks: 'success',
  mutual_funds: 'purple',
  real_estate: 'warning',
  gold: 'warning',
  crypto: 'destructive',
  other: 'secondary',
}

const TYPE_LABEL: Record<string, string> = {
  bank: 'Bank / FD',
  stocks: 'Stocks',
  mutual_funds: 'Mutual Funds',
  real_estate: 'Real Estate',
  gold: 'Gold',
  crypto: 'Crypto',
  other: 'Other',
}

export default function Portfolio() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [totalValue, setTotalValue] = useState(0)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<AssetCreate>({
    name: '',
    asset_type: '',
    value: 0,
    currency: 'INR',
    description: '',
  })

  const loadAssets = async () => {
    try {
      const [assetList, summary] = await Promise.all([
        portfolioApi.listAssets(),
        portfolioApi.getSummary(),
      ])
      setAssets(assetList)
      setTotalValue(summary.total_value)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAssets() }, [])

  const handleCreate = async () => {
    if (!form.name || !form.asset_type || form.value <= 0) return
    await portfolioApi.createAsset(form)
    setDialogOpen(false)
    setForm({ name: '', asset_type: '', value: 0, currency: 'INR', description: '' })
    loadAssets()
  }

  const handleDelete = async (id: number) => {
    await portfolioApi.deleteAsset(id)
    loadAssets()
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Portfolio</h1>
          <p className="text-sm text-muted-foreground mt-1">Track all your assets in one place</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Asset
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Asset</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Asset Name</Label>
                <Input
                  placeholder="e.g. HDFC Savings Account"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Asset Type</Label>
                <Select
                  value={form.asset_type}
                  onValueChange={v => setForm(f => ({ ...f, asset_type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSET_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Current Value (INR)</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.value || ''}
                  onChange={e => setForm(f => ({ ...f, value: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (optional)</Label>
                <Textarea
                  placeholder="Add any notes about this asset..."
                  rows={2}
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate}>Add Asset</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Total Value */}
      <Card className="mb-6 bg-gradient-to-r from-violet-50 to-indigo-50 border-violet-100">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-violet-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Portfolio Value</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalValue)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Asset List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : assets.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <TrendingUp className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-muted-foreground">No assets added yet</p>
            <p className="text-sm text-muted-foreground mt-1">Click "Add Asset" to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {assets.map(asset => (
            <Card key={asset.id} className="hover:border-gray-300 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-gray-900">{asset.name}</span>
                        <Badge variant={TYPE_BADGE[asset.asset_type] as never || 'secondary'} className="text-xs">
                          {TYPE_LABEL[asset.asset_type] || asset.asset_type}
                        </Badge>
                      </div>
                      {asset.description && (
                        <p className="text-sm text-muted-foreground mt-0.5 truncate">{asset.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 ml-4">
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatCurrency(asset.value)}</p>
                      <p className="text-xs text-muted-foreground">{asset.currency}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(asset.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
