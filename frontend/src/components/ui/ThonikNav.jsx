import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, GitMerge, BarChart2 } from 'lucide-react'

function ThonikNav() {
  const location = useLocation()
    const navItems = [
      { name: 'DASHBOARD', path: '/dashboard', icon: Activity },
      { name: 'ALGORITHMS', path: '/algorithms', icon: Activity },
      { name: 'THEORY', path: '/theory', icon: GitMerge },
      { name: 'ROUTING', path: '/routing', icon: GitMerge },
      { name: 'RACE', path: '/comparison', icon: BarChart2 },
      { name: 'ANALYTICS', path: '/analytics', icon: BarChart2 },
      { name: 'REPLAY', path: '/replay', icon: Activity },
    ]

  return (
    <nav className="w-full border-b-8 border-thonik-black bg-thonik-white sticky top-0 z-50">
      <div className="max-w-screen-2xl mx-auto px-6 h-24 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-12 h-12 bg-thonik-black text-thonik-white flex items-center justify-center font-display text-4xl group-hover:bg-thonik-accent transition-colors">
            M
          </div>
          <span className="text-4xl font-display uppercase tracking-tighter">
            MetroMind
          </span>
        </Link>
        
        <div className="flex gap-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative px-6 py-3 flex items-center gap-3 font-display text-xl uppercase group overflow-hidden border-4 border-transparent hover:border-thonik-black transition-colors"
              >
                {isActive && (
                  <motion.div
                    layoutId="thonik-nav-active"
                    className="absolute inset-0 bg-thonik-black"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <item.icon className={`w-6 h-6 relative z-10 ${isActive ? 'text-thonik-white' : 'text-thonik-black group-hover:text-thonik-accent'}`} />
                <span className={`relative z-10 ${isActive ? 'text-thonik-white' : 'text-thonik-black'}`}>
                  {item.name}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

export default ThonikNav
