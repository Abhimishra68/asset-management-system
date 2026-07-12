import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { Role } from '@assetflow/shared';
import { 
  LayoutDashboard, 
  Package, 
  Calendar, 
  Wrench, 
  ShieldCheck, 
  Building2, 
  BarChart3, 
  LogOut, 
  Bell, 
  ChevronRight, 
  Menu,
  X,
  User
} from 'lucide-react';

export const DashboardShell: React.FC = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Assets', path: '/assets', icon: Package, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Bookings', path: '/bookings', icon: Calendar, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Org Setup', path: '/org', icon: Building2, roles: [Role.Admin] },
    { name: 'Audits', path: '/audits', icon: ShieldCheck, roles: [Role.Admin] },
    { name: 'Analytics', path: '/analytics', icon: BarChart3, roles: [Role.Admin, Role.AssetManager] },
  ];

  const filteredNavItems = navItems.filter(item => user && item.roles.includes(user.role));

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-slate-900 border-r border-slate-800 transition-transform duration-300 transform lg:translate-x-0 lg:static lg:inset-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-slate-950">AF</div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-200 bg-clip-text text-transparent">AssetFlow</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon size={20} className={isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'} />
                <span>{item.name}</span>
                {isActive && <ChevronRight size={16} className="ml-auto text-emerald-400" />}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3 px-2 py-3 rounded-lg bg-slate-900/60 border border-slate-800 mb-2">
            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-emerald-400 border border-slate-700">
              <User size={18} />
            </div>
            <div className="overflow-hidden">
              <h4 className="text-sm font-semibold truncate text-slate-200">{user?.name}</h4>
              <p className="text-xs text-slate-500 truncate font-mono">{user?.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/20 hover:bg-red-500/5 transition-all duration-200 text-sm font-medium"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between h-16 px-6 bg-slate-900/50 border-b border-slate-800 backdrop-blur-md">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg border border-slate-800 bg-slate-900"
          >
            <Menu size={20} />
          </button>

          <div className="hidden lg:block">
            <h1 className="text-lg font-semibold text-slate-200">
              {location.pathname === '/' ? 'System Overview' : location.pathname.substring(1).split('/').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' > ')}
            </h1>
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-4">
            {/* Notification Placeholder */}
            <div className="relative">
              <button className="p-2 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-900 transition-all duration-200">
                <Bell size={18} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full"></span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-950">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
