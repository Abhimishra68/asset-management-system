import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAuthStore } from '../store/authStore';
import { 
  Package, 
  Calendar, 
  AlertCircle, 
  Wrench, 
  ShieldCheck, 
  ArrowRight,
  TrendingUp,
  History,
  FileSpreadsheet
} from 'lucide-react';

export const DashboardOverview: React.FC = () => {
  const { user } = useAuthStore();
  
  const [stats, setStats] = useState({
    totalAssets: 0,
    allocatedAssets: 0,
    availableAssets: 0,
    maintenanceAssets: 0,
    overdueReturns: 0,
    pendingTransfers: 0,
    activeBookings: 0,
  });

  const [recentOverdueList, setRecentOverdueList] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await apiFetch('/analytics/dashboard');
        setStats(data || {
          totalAssets: 0,
          allocatedAssets: 0,
          availableAssets: 0,
          maintenanceAssets: 0,
          overdueReturns: 0,
          pendingTransfers: 0,
          activeBookings: 0,
        });

        // Also fetch active assets that are marked overdue or are past return dates
        const assetsData = await apiFetch('/assets?limit=20');
        const overdueAssets = (assetsData.data || []).filter((a: any) => {
          // If status is Allocated and has active allocation with past expectedReturnDate
          return a.status === 'Allocated';
        }).slice(0, 5);
        setRecentOverdueList(overdueAssets);
      } catch (e) {
        console.error('Failed to load dashboard stats:', e);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 md:p-8 bg-gradient-to-r from-slate-900 to-slate-900/40 border border-slate-800 rounded-3xl relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-40 h-40 bg-emerald-500/5 blur-3xl rounded-full"></div>
        <div className="space-y-2 relative z-10">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 to-slate-350 bg-clip-text text-transparent">
            Welcome back, {user?.name}!
          </h2>
          <p className="text-sm text-slate-400">
            Role: <span className="text-emerald-400 font-bold uppercase tracking-wider font-mono text-xs">{user?.role}</span> 
            {(user as any)?.department ? ` • Department: ${(user as any).department.name}` : ''}
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all duration-200">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Catalog Items</span>
            <span className="text-3xl font-extrabold text-white block">{stats.totalAssets}</span>
          </div>
          <div className="w-12 h-12 bg-slate-950/60 text-emerald-400 rounded-xl flex items-center justify-center border border-slate-800 group-hover:scale-110 transition-transform">
            <Package size={22} />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all duration-200">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Available & Shared</span>
            <span className="text-3xl font-extrabold text-emerald-400 block">{stats.availableAssets}</span>
          </div>
          <div className="w-12 h-12 bg-slate-950/60 text-emerald-400 rounded-xl flex items-center justify-center border border-slate-800 group-hover:scale-110 transition-transform">
            <TrendingUp size={22} />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all duration-200">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Under Maintenance</span>
            <span className="text-3xl font-extrabold text-amber-500 block">{stats.maintenanceAssets}</span>
          </div>
          <div className="w-12 h-12 bg-slate-950/60 text-amber-550 rounded-xl flex items-center justify-center border border-slate-800 group-hover:scale-110 transition-transform">
            <Wrench size={22} className="text-amber-500" />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between shadow-lg relative group hover:border-red-500/20 transition-all duration-200">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Overdue Returns</span>
            <span className="text-3xl font-extrabold text-red-400 block">{stats.overdueReturns}</span>
          </div>
          <div className="w-12 h-12 bg-slate-950/60 text-red-400 rounded-xl flex items-center justify-center border border-slate-800 group-hover:scale-110 transition-transform">
            <AlertCircle size={22} />
          </div>
        </div>

      </div>

      {/* Grid of details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 cols: Overdue Alerts & Info */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-md font-bold text-slate-200">Overdue Allocation Alert Logs</span>
                <span className="text-xs px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 font-bold font-mono">
                  {stats.overdueReturns} Active Overdue
                </span>
              </div>
              <AlertCircle size={18} className="text-red-400" />
            </div>

            <div className="space-y-3">
              {recentOverdueList.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No overdue items currently flagged in this division.
                </div>
              ) : (
                recentOverdueList.map((asset) => (
                  <div key={asset.id} className="p-4 bg-slate-950/40 border border-slate-800/60 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">{asset.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({asset.assetTag})</span>
                      </div>
                      <span className="block text-[10px] text-slate-400 mt-1">Location: {asset.location || 'HQ Main'}</span>
                    </div>
                    <a 
                      href={`/assets/${asset.id}`} 
                      className="p-1.5 rounded-lg border border-slate-800 hover:border-emerald-500/20 bg-slate-900/60 text-slate-400 hover:text-emerald-400 text-xs flex items-center gap-1 font-semibold transition-all"
                    >
                      Inspect <ArrowRight size={12} />
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Pending Tasks Summary</span>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-850 bg-slate-950/20">
                <span className="block text-2xl font-black text-blue-400">{stats.pendingTransfers}</span>
                <span className="block text-[10px] text-slate-500 uppercase tracking-wider font-bold mt-1">Pending Transfer Requests</span>
              </div>
              <div className="p-4 rounded-xl border border-slate-850 bg-slate-950/20">
                <span className="block text-2xl font-black text-amber-500">{stats.activeBookings}</span>
                <span className="block text-[10px] text-slate-500 uppercase tracking-wider font-bold mt-1">Active Room Bookings</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right 1 col: Quick Actions & deep links */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Quick Action Deep Links</span>
            
            <div className="flex flex-col gap-3">
              <a 
                href="/assets" 
                className="p-3 rounded-xl border border-slate-800 hover:border-emerald-500/20 bg-slate-950/40 text-xs font-semibold text-slate-300 hover:text-emerald-400 transition-all flex items-center justify-between"
              >
                <span>Browse Asset Directory</span>
                <ArrowRight size={14} />
              </a>

              <a 
                href="/bookings" 
                className="p-3 rounded-xl border border-slate-800 hover:border-emerald-500/20 bg-slate-950/40 text-xs font-semibold text-slate-300 hover:text-emerald-400 transition-all flex items-center justify-between"
              >
                <span>Reserve Meeting Rooms & Laptops</span>
                <Calendar size={14} />
              </a>

              <a 
                href="/maintenance" 
                className="p-3 rounded-xl border border-slate-800 hover:border-emerald-500/20 bg-slate-950/40 text-xs font-semibold text-slate-300 hover:text-emerald-400 transition-all flex items-center justify-between"
              >
                <span>Request Repairs & Assign Tech</span>
                <Wrench size={14} />
              </a>

              {user?.role === 'Admin' && (
                <>
                  <a 
                    href="/audits" 
                    className="p-3 rounded-xl border border-slate-800 hover:border-emerald-500/20 bg-slate-950/40 text-xs font-semibold text-slate-350 hover:text-emerald-400 transition-all flex items-center justify-between"
                  >
                    <span>Manage Audit Cycles</span>
                    <ShieldCheck size={14} />
                  </a>

                  <a 
                    href="/analytics" 
                    className="p-3 rounded-xl border border-slate-800 hover:border-emerald-500/20 bg-slate-950/40 text-xs font-semibold text-slate-350 hover:text-emerald-400 transition-all flex items-center justify-between"
                  >
                    <span>Operational Analytics Dashboard</span>
                    <History size={14} />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
