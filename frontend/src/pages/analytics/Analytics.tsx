import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  AreaChart, 
  Area 
} from 'recharts';
import { FileSpreadsheet, Download, RefreshCw, BarChart2 } from 'lucide-react';

export const Analytics: React.FC = () => {
  const [utilizationData, setUtilizationData] = useState<any[]>([]);
  const [maintenanceData, setMaintenanceData] = useState<any[]>([]);
  const [departmentData, setDepartmentData] = useState<any[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [util, maint, dept, heat] = await Promise.all([
        apiFetch('/analytics/utilization'),
        apiFetch('/analytics/maintenance'),
        apiFetch('/analytics/department'),
        apiFetch('/analytics/heatmap'),
      ]);

      setUtilizationData(util || []);
      setMaintenanceData(maint || []);
      setDepartmentData(dept || []);
      setHeatmapData(heat || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleExportCsv = () => {
    // Standard link download trigger mapping to authorized endpoint
    const token = localStorage.getItem('accessToken');
    const url = `/api/analytics/export-csv`;
    
    // Create temporary link injecting bearer auth token or simply download directly via window.open
    // (since it's a GET request, we can append token as query if backend supports it, or use standard fetch download)
    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(response => response.blob())
      .then(blob => {
        const localUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = localUrl;
        a.download = 'assets.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(err => console.error('Failed to export CSV:', err));
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#64748b'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">System Operational Analytics</h2>
          <p className="text-sm text-slate-400">Track asset distribution, repair frequencies, utilization heatmaps, and download audit reports.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchAnalytics}
            className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 text-slate-400 hover:text-slate-200 transition-all flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={handleExportCsv}
            className="p-2.5 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-all flex items-center gap-1.5 text-xs font-semibold"
          >
            <FileSpreadsheet size={14} /> Export Assets CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500 flex flex-col items-center justify-center gap-2">
          <RefreshCw size={24} className="animate-spin text-emerald-400" />
          <span>Crunching real-time transactional logs...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Chart 1: Utilization Rate */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Asset Utilization Rate</span>
            <div className="h-64 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={utilizationData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="status"
                  >
                    {utilizationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Maintenance Frequency */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Maintenance Requests by Category</span>
            <div className="h-64">
              {maintenanceData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No maintenance tickets registered.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={maintenanceData}>
                    <XAxis dataKey="category" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 3: Department Summary */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Active Allocations by Division</span>
            <div className="h-64">
              {departmentData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No active allocations assigned.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentData} layout="vertical">
                    <XAxis type="number" stroke="#64748b" fontSize={10} />
                    <YAxis dataKey="department" type="category" stroke="#64748b" fontSize={10} width={80} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                    <Bar dataKey="count" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 4: Booking Heatmap */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Shared Resource Booking Peak Hours</span>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={heatmapData}>
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={10} tickFormatter={(h) => `${h}:00`} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                    labelFormatter={(h) => `Hour ${h}:00`}
                  />
                  <Area type="monotone" dataKey="count" stroke="#f59e0b" fill="rgba(245,158,11,0.1)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};
