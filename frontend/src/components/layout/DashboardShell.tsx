import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { apiFetch } from '../../utils/api';
import { io } from 'socket.io-client';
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
  User,
  Check,
  History,
  ArrowLeftRight
} from 'lucide-react';

export const DashboardShell: React.FC = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Real-time notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!user) return;

    // 1. Fetch historical notifications
    const fetchNotifications = async () => {
      try {
        const data = await apiFetch('/notifications');
        setNotifications(data || []);
      } catch (err) {
        console.error('Failed to load notifications history:', err);
      }
    };
    fetchNotifications();

    // 2. Connect via Socket.io
    const socketUrl = window.location.hostname === 'localhost' ? 'http://localhost:3000' : window.location.origin;
    const socket = io(socketUrl, {
      query: { userId: user.id },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('Connected to real-time notification socket gateway');
    });

    socket.on('notification', (newNotif) => {
      setNotifications(prev => [newNotif, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const markAsRead = async (id: string) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Assets', path: '/assets', icon: Package, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Bookings', path: '/bookings', icon: Calendar, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead, Role.Employee] },
    { name: 'Transfer Requests', path: '/transfers', icon: ArrowLeftRight, roles: [Role.Admin, Role.AssetManager, Role.DepartmentHead] },
    { name: 'Org Setup', path: '/org', icon: Building2, roles: [Role.Admin] },
    { name: 'Audits', path: '/audits', icon: ShieldCheck, roles: [Role.Admin] },
    { name: 'Analytics', path: '/analytics', icon: BarChart3, roles: [Role.Admin, Role.AssetManager] },
    { name: 'Activity Logs', path: '/activity-logs', icon: History, roles: [Role.Admin] },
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
        <header className="flex items-center justify-between h-16 px-6 bg-slate-900/50 border-b border-slate-800 backdrop-blur-md relative">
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
          <div className="flex items-center gap-4 relative">
            {/* Notification Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-900 transition-all duration-200 relative"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-500 rounded-full text-[9px] font-bold text-slate-950 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden">
                  <div className="p-4 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Inbox Notifications</span>
                    <span className="text-[10px] text-slate-500 font-medium">Real-time alerts</span>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-850">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">Inbox is empty. All caught up!</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => markAsRead(n.id)}
                          className={`p-4 text-xs cursor-pointer transition-all ${n.isRead ? 'bg-transparent text-slate-400' : 'bg-emerald-500/5 text-slate-200 hover:bg-emerald-500/10'}`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="font-semibold block text-slate-300">{n.type}</span>
                            {!n.isRead && <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5"></span>}
                          </div>
                          <p className="mt-1 text-slate-400 leading-normal">{n.message}</p>
                          <span className="block text-[9px] text-slate-600 mt-2">{new Date(n.createdAt).toLocaleTimeString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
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
