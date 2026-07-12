import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { History, Search, Filter, ShieldAlert } from 'lucide-react';

export const ActivityLogs: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [actorId, setActorId] = useState('');
  const [entityType, setEntityType] = useState('');
  const [limit, setLimit] = useState('50');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (actorId) params.append('actorId', actorId);
      if (entityType) params.append('entityType', entityType);
      if (limit) params.append('limit', limit);

      const data = await apiFetch(`/activity-logs?${params.toString()}`);
      setLogs(data || []);
    } catch (e) {
      console.error('Failed to load activity logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actorId, entityType, limit]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight">Security Audit Logs</h2>
        <p className="text-sm text-slate-400">Complete immutable history log trail of administrative and organizational operations.</p>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-wrap gap-4 items-center shadow-md">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          <Filter size={14} className="text-emerald-400" />
          <span>Filters:</span>
        </div>

        <div className="flex flex-1 min-w-[200px] items-center gap-2">
          <Search size={14} className="text-slate-500" />
          <input
            type="text"
            placeholder="Search Actor User ID..."
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 placeholder-slate-650 text-xs focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Entities</option>
            <option value="Asset">Asset</option>
            <option value="Allocation">Allocation</option>
            <option value="Booking">Booking</option>
            <option value="MaintenanceRequest">Maintenance</option>
            <option value="AuditCycle">Audit</option>
            <option value="Department">Department</option>
            <option value="Employee">Employee</option>
          </select>
        </div>

        <div>
          <select
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
          >
            <option value="20">20 entries</option>
            <option value="50">50 entries</option>
            <option value="100">100 entries</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/10 shadow-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Actor ID</th>
              <th className="px-6 py-4">Action Event</th>
              <th className="px-6 py-4">Entity Type</th>
              <th className="px-6 py-4">Entity ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-850 text-xs">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  Loading security audit trail...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  No activity logs matched your filter query.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-900/20 transition-all font-mono">
                  <td className="px-6 py-4 text-slate-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-slate-350 truncate max-w-[120px]" title={log.actorId}>
                    {log.actorId}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-200">
                    {log.action}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex px-2 py-0.5 rounded bg-slate-800 text-slate-450 border border-slate-700 font-bold uppercase text-[9px]">
                      {log.entityType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 truncate max-w-[120px]" title={log.entityId}>
                    {log.entityId}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
