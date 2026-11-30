import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { portfolioApi, familyApi, willApi, type PortfolioSummary, type WillEntry } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, Users, FileText, PieChart, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const ASSET_TYPE_LABELS: Record<string, string> = {
  bank: 'Bank / FD',
  stocks: 'Stocks',
  mutual_funds: 'Mutual Funds',
  real_estate: 'Real Estate',
  gold: 'Gold',
  crypto: 'Crypto',
  other: 'Other',
}

const ASSET_TYPE_COLORS: Record<string, string> = {
  bank: 'info',
  stocks: 'success',
  mutual_funds: 'purple',
  real_estate: 'warning',
  gold: 'warning',
  crypto: 'destructive',
  other: 'secondary',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<PortfolioSummary | null>(null)
  const [familyCount, setFamilyCount] = useState(0)
  const [willEntries, setWillEntries] = useState<WillEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, members, entries] = await Promise.all([
          portfolioApi.getSummary(),
          familyApi.listMembers(),
          willApi.listEntries(),
        ])
        setSummary(s)
        setFamilyCount(members.length)
        setWillEntries(entries)
      } catch {
        // silent
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const totalWillPercentage = willEntries.reduce((sum, e) => sum + e.percentage, 0)
  const willCoverage = Math.min(totalWillPercentage, 100)

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Your financial overview at a glance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card
          className="cursor-pointer hover:border-violet-200 transition-colors"
          onClick={() => navigate('/portfolio')}
        >
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Net Worth</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(summary?.total_value ?? 0)}
                </p>
              </div>
              <div className="p-2 bg-violet-50 rounded-lg">
                <TrendingUp className="w-5 h-5 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-violet-200 transition-colors"
          onClick={() => navigate('/portfolio')}
        >
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Assets</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summary?.asset_count ?? 0}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Total items</p>
              </div>
              <div className="p-2 bg-blue-50 rounded-lg">
                <PieChart className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-violet-200 transition-colors"
          onClick={() => navigate('/family')}
        >
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Family</p>
                <p className="text-2xl font-bold text-gray-900">{familyCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Members added</p>
              </div>
              <div className="p-2 bg-emerald-50 rounded-lg">
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-violet-200 transition-colors"
          onClick={() => navigate('/will')}
        >
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Will Coverage</p>
                <p className="text-2xl font-bold text-gray-900">{willCoverage.toFixed(0)}%</p>
                <p className="text-xs text-muted-foreground mt-1">Estate allocated</p>
              </div>
              <div className="p-2 bg-amber-50 rounded-lg">
                <FileText className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Asset Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Asset Breakdown</CardTitle>
              <button
                onClick={() => navigate('/portfolio')}
                className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700"
              >
                View all <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {summary && Object.keys(summary.by_type).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(summary.by_type)
                  .sort(([, a], [, b]) => b - a)
                  .map(([type, value]) => {
                    const pct = summary.total_value > 0 ? (value / summary.total_value) * 100 : 0
                    return (
                      <div key={type}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <Badge variant={ASSET_TYPE_COLORS[type] as never || 'secondary'} className="text-xs">
                              {ASSET_TYPE_LABELS[type] || type}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-medium text-gray-900">{formatCurrency(value)}</span>
                            <span className="text-xs text-muted-foreground ml-2">{pct.toFixed(1)}%</span>
                          </div>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-violet-400 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
              </div>
            ) : (
              <div className="text-center py-8">
                <PieChart className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No assets yet</p>
                <button
                  onClick={() => navigate('/portfolio')}
                  className="text-xs text-violet-600 hover:underline mt-1"
                >
                  Add your first asset
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Tips */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Financial Tips</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                {
                  tip: 'Maintain 6-12 months of expenses as emergency fund in liquid assets.',
                  category: 'Emergency Fund',
                },
                {
                  tip: 'Allocate at least 10-15% of income towards long-term investments via SIPs.',
                  category: 'Investments',
                },
                {
                  tip: 'Ensure your will covers 100% of your estate for peace of mind.',
                  category: 'Estate Planning',
                },
                {
                  tip: 'Review and update nominations on all accounts annually.',
                  category: 'Nominations',
                },
                {
                  tip: 'Diversify across equity, debt, gold, and real estate for balanced growth.',
                  category: 'Diversification',
                },
              ].map((item, i) => (
                <div key={i} className="flex gap-3">
                  <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0 mt-1.5" />
                  <div>
                    <span className="text-xs font-medium text-violet-700 uppercase tracking-wide">
                      {item.category}
                    </span>
                    <p className="text-sm text-gray-600 mt-0.5">{item.tip}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
