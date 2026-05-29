import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Route,
  GitBranch,
  BarChart3,
  Brain,
  Settings,
  Info
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/routing', icon: Route, label: 'Routing' },
  { path: '/algorithms', icon: GitBranch, label: 'Algorithms' },
  { path: '/comparison', icon: BarChart3, label: 'Comparison' },
]

function Sidebar() {
  return (
    <aside className="w-64 bg-metro-darker border-r border-gray-800 flex flex-col">
      <div className="h-14 flex items-center justify-center border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-gradient">MetroMind</span>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                isActive
                  ? 'bg-primary-600/20 text-primary-400 border border-primary-600/30'
                  : 'text-gray-400 hover:bg-metro-accent/50 hover:text-white'
              )
            }
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <div className="card bg-metro-accent/30 p-3">
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
            <Info className="w-4 h-4" />
            <span>Quick Stats</span>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500">Algorithms</span>
              <span className="text-primary-400">8 available</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">AI Models</span>
              <span className="text-primary-400">2 ready</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
