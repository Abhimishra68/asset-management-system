import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAuthStore } from '../store/authStore';
import { LayoutDashboard, Package, Calendar, AlertCircle, Wrench, ShieldCheck } from 'lucide-react';

export const DashboardOverview: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    totalAssets: 0,
    allocatedAssets: 0,
    availableAssets: 0,
    maintenanceCount: 0,
  });

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const assetsData = await apiFetch('/assets?limit=100');
        const assets = assetsData.data || [];
        const totalAssets = assets.length;
        const allocatedAssets = assets.filter((a: any) => a.status === 'Allocated').length;
        const availableAssets = assets.filter((a: any) => a.status === 'Available').length;
        const maintenanceCount = assets.filter((a: any) => a.status === 'UnderMaintenance').length;

        setStats({
          totalAssets,
          allocatedAssets,
          availableAssets,
          maintenanceCount,
        });
      } catch (e) {
        console.error(e);
      }
    };
    fetchDashboardStats();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">System Overview</h2>
        <p className="text-sm text-slate-400">Welcome back, {user?.name}. Here is a summary of your workspace physically managed items.</p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Total Registered Assets</span>
            <span className="text-3xl font-extrabold text-white block">{stats.totalAssets}</span>
          </div>
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-500/10">
            <Package size={22} />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Allocated Assets</span>
            <span className="text-3xl font-extrabold text-amber-400 block">{stats.allocatedAssets}</span>
          </div>
          <div className="w-12 h-12 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center border border-amber-500/10">
            <AlertCircle size={22} />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Available Assets</span>
            <span className="text-3xl font-extrabold text-emerald-400 block">{stats.availableAssets}</span>
          </div>
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-500/10">
            <CheckIcon size={22} />
          </div>
        </div>

        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Under Maintenance</span>
            <span className="text-3xl font-extrabold text-red-400 block">{stats.maintenanceCount}</span>
          </div>
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-xl flex items-center justify-center border border-red-500/10">
            <Wrench size={22} />
          </div>
        </div>
      </div>

      {/* Quick Action links */}
      <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
        <h3 className="text-lg font-semibold text-slate-200">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <a href="/assets" className="p-4 rounded-xl border border-slate-800 hover:border-emerald-500/20 hover:bg-emerald-500/5 bg-slate-950/40 transition-all duration-200 flex flex-col justify-between h-28 group">
            <Package size={20} className="text-slate-400 group-hover:text-emerald-400" />
            <span className="text-sm font-semibold text-slate-200">Asset Directory & Lifecycle</span>
          </a>
          <a href="/bookings" className="p-4 rounded-xl border border-slate-800 hover:border-emerald-500/20 hover:bg-emerald-500/5 bg-slate-950/40 transition-all duration-200 flex flex-col justify-between h-28 group">
            <Calendar size={20} className="text-slate-400 group-hover:text-emerald-400" />
            <span className="text-sm font-semibold text-slate-200">Resource Booking Calendar</span>
          </a>
          <a href="/maintenance" className="p-4 rounded-xl border border-slate-800 hover:border-emerald-500/20 hover:bg-emerald-500/5 bg-slate-950/40 transition-all duration-200 flex flex-col justify-between h-28 group">
            <Wrench size={20} className="text-slate-400 group-hover:text-emerald-400" />
            <span className="text-sm font-semibold text-slate-200">Maintenance Request System</span>
          </a>
        </div>
      </div>
    </div>
  );
};

const CheckIcon = ({ size }: { size: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5"/>
  </svg>
);
