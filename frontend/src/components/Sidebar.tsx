import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  PieChart,
  Users,
  FileText,
  MessageSquare,
  TrendingUp,
  Activity,
  Heart,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/portfolio', label: 'Portfolio', icon: PieChart },
  { to: '/live-portfolio', label: 'Live Portfolio', icon: Activity },
  { to: '/family', label: 'Family', icon: Users },
  { to: '/will', label: 'Will & Estate', icon: FileText },
  { to: '/afterlife', label: 'Afterlife', icon: Heart },
  { to: '/advisor', label: 'AI Advisor', icon: MessageSquare },
]

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 border-r border-border bg-white flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-semibold text-gray-900 tracking-tight">WealthWise</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-violet-50 text-violet-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-border">
        <p className="text-xs text-muted-foreground">Personal Finance & Estate</p>
        <p className="text-xs text-muted-foreground">Planning Platform</p>
      </div>
    </aside>
  )
}
