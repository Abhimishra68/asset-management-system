import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { MaintenanceStatus, Role } from '@assetflow/shared';
import { useAuthStore } from '../../store/authStore';
import { Plus, Check, ArrowRight, User, AlertOctagon, Wrench, Search, Upload, Clock, Sparkles } from 'lucide-react';

export const Maintenance: React.FC = () => {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [raiseSuccess, setRaiseSuccess] = useState(false);
  const [raiseError, setRaiseError] = useState<string | null>(null);

  // Search assets
  const [assetSearch, setAssetSearch] = useState('');

  // Technician ID inputs per request card
  const [techInputs, setTechInputs] = useState<Record<string, string>>({});

  // Notification
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const showMsg = (text: string, isError = false) => {
    setMsg({ text, isError });
    setTimeout(() => setMsg(null), 4000);
  };

  const fetchRequests = async () => {
    try {
      const data = await apiFetch('/maintenance-requests');
      setRequests(data || []);
    } catch (e: any) {
      showMsg('Failed to load maintenance requests', true);
    }
  };

  const fetchAssetsForPicker = async () => {
    try {
      const params = new URLSearchParams();
      if (assetSearch) params.append('search', assetSearch);
      params.append('limit', '50');
      const data = await apiFetch(`/assets?${params.toString()}`);
      setAssets(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchRequests();
    fetchAssetsForPicker();
  }, []);

  useEffect(() => {
    fetchAssetsForPicker();
  }, [assetSearch]);

  const handleRaiseRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRaiseError(null);
    setRaiseSuccess(false);

    try {
      const formData = new FormData();
      formData.append('assetId', selectedAssetId);
      formData.append('issueDescription', issueDescription);
      formData.append('priority', priority);
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/maintenance-requests', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Request failed with status ${response.status}`);
      }

      setRaiseSuccess(true);
      setSelectedAssetId('');
      setIssueDescription('');
      setPhotoFile(null);
      fetchRequests();
      setTimeout(() => setRaiseSuccess(false), 3000);
    } catch (err: any) {
      setRaiseError(err.message || 'Failed to submit request.');
    }
  };

  // Workflow Actions
  const handleApprove = async (id: string) => {
    try {
      await apiFetch(`/maintenance-requests/${id}/approve`, { method: 'POST' });
      showMsg('Maintenance request approved. Asset status set to Under Maintenance.');
      fetchRequests();
    } catch (e: any) {
      showMsg(e.message || 'Approval failed', true);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await apiFetch(`/maintenance-requests/${id}/reject`, { method: 'POST' });
      showMsg('Maintenance request rejected.');
      fetchRequests();
    } catch (e: any) {
      showMsg(e.message || 'Rejection failed', true);
    }
  };

  const handleAssignTech = async (id: string) => {
    const techName = techInputs[id];
    if (!techName || !techName.trim()) {
      showMsg('Please input technician details', true);
      return;
    }
    try {
      await apiFetch(`/maintenance-requests/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ technicianAssignedId: techName.trim() }),
      });
      showMsg('Technician assigned successfully.');
      setTechInputs({ ...techInputs, [id]: '' });
      fetchRequests();
    } catch (e: any) {
      showMsg(e.message || 'Tech assignment failed', true);
    }
  };

  const handleStartWork = async (id: string) => {
    try {
      await apiFetch(`/maintenance-requests/${id}/start`, { method: 'POST' });
      showMsg('Work set in progress.');
      fetchRequests();
    } catch (e: any) {
      showMsg(e.message || 'Operation failed', true);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await apiFetch(`/maintenance-requests/${id}/resolve`, { method: 'POST' });
      showMsg('Maintenance request resolved. Asset is now Available.');
      fetchRequests();
    } catch (e: any) {
      showMsg(e.message || 'Resolution failed', true);
    }
  };

  const isAssetManager = user?.role === Role.Admin || user?.role === Role.AssetManager;

  // Filter requests into columns for Kanban representation
  const columns: Record<MaintenanceStatus, any[]> = {
    [MaintenanceStatus.Pending]: requests.filter(r => r.status === MaintenanceStatus.Pending),
    [MaintenanceStatus.Approved]: requests.filter(r => r.status === MaintenanceStatus.Approved),
    [MaintenanceStatus.TechnicianAssigned]: requests.filter(r => r.status === MaintenanceStatus.TechnicianAssigned),
    [MaintenanceStatus.InProgress]: requests.filter(r => r.status === MaintenanceStatus.InProgress),
    [MaintenanceStatus.Resolved]: requests.filter(r => r.status === MaintenanceStatus.Resolved),
    [MaintenanceStatus.Rejected]: requests.filter(r => r.status === MaintenanceStatus.Rejected),
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'Critical': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'High': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'Medium': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight">Maintenance Management</h2>
        <p className="text-sm text-slate-400">Raise maintenance requests, assign engineering technicians, and track statuses.</p>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl border text-sm font-medium ${
          msg.isError ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Raise request form */}
        <div className="space-y-6 lg:col-span-1">
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Report Asset Issue</span>
            
            <form onSubmit={handleRaiseRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Search & Pick Asset</label>
                <div className="relative mb-2">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={assetSearch}
                    onChange={(e) => setAssetSearch(e.target.value)}
                    placeholder="Type name or tag..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 placeholder-slate-650 focus:outline-none focus:border-emerald-500 text-xs"
                  />
                </div>
                <select
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                >
                  <option value="">Select asset...</option>
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>{asset.name} ({asset.assetTag})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Issue Description</label>
                <textarea
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                  placeholder="e.g. Screen flickering when charger is plugged in."
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Priority Level</label>
                <div className="grid grid-cols-4 gap-2">
                  {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        priority === p
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Attach Photo (Optional)</label>
                <div className="border border-dashed border-slate-800 rounded-xl p-4 text-center cursor-pointer bg-slate-950/20 relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload size={18} className="mx-auto text-slate-500 mb-1" />
                  <span className="block text-[10px] text-slate-400 font-medium">
                    {photoFile ? photoFile.name : 'Upload issue snapshot'}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!selectedAssetId}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-40 text-sm transition-all"
              >
                Raise Ticket
              </button>
            </form>

            {raiseSuccess && (
              <div className="p-3 border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
                <Check size={14} />
                <span>Ticket registered successfully.</span>
              </div>
            )}

            {raiseError && (
              <div className="p-3 border border-red-500/20 bg-red-500/10 text-red-400 rounded-xl text-xs">
                {raiseError}
              </div>
            )}
          </div>
        </div>

        {/* Kanban Board columns representation */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center pb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Maintenance Board</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock size={12} />
              <span>Real-time status tracking active</span>
            </div>
          </div>

          {/* Grid of Columns (4 key active columns + Resolved/Rejected) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Column A: PENDING */}
            <div className="space-y-4">
              <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-center justify-between border-l-4 border-l-amber-500">
                <span className="text-xs font-bold text-slate-200">Pending Review</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">{columns.Pending.length}</span>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {columns.Pending.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-600">No pending tickets.</div>
                ) : (
                  columns.Pending.map((req) => (
                    <div key={req.id} className="p-4 border border-slate-800 bg-slate-950/40 rounded-xl space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border ${getPriorityColor(req.priority)}`}>
                            {req.priority}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">{req.asset?.assetTag}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-200 line-clamp-1">{req.asset?.name}</h4>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{req.issueDescription}</p>
                      </div>
                      {isAssetManager && (
                        <div className="flex gap-2 pt-2 border-t border-slate-900">
                          <button
                            onClick={() => handleApprove(req.id)}
                            className="flex-1 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] hover:bg-emerald-400"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(req.id)}
                            className="flex-1 py-1 rounded bg-slate-800 text-slate-300 font-bold text-[10px] hover:bg-slate-700 border border-slate-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column B: APPROVED */}
            <div className="space-y-4">
              <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-center justify-between border-l-4 border-l-blue-500">
                <span className="text-xs font-bold text-slate-200">Approved / Assign Tech</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">{columns.Approved.length}</span>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {columns.Approved.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-600">No approved tickets awaiting technician.</div>
                ) : (
                  columns.Approved.map((req) => (
                    <div key={req.id} className="p-4 border border-slate-800 bg-slate-950/40 rounded-xl space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border ${getPriorityColor(req.priority)}`}>
                            {req.priority}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">{req.asset?.assetTag}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-200 line-clamp-1">{req.asset?.name}</h4>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{req.issueDescription}</p>
                      </div>
                      
                      {isAssetManager ? (
                        <div className="pt-2 border-t border-slate-900 space-y-2">
                          <input
                            type="text"
                            placeholder="Technician details..."
                            value={techInputs[req.id] || ''}
                            onChange={(e) => setTechInputs({ ...techInputs, [req.id]: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-800 bg-slate-950 text-slate-200 placeholder-slate-650 text-[10px] focus:outline-none"
                          />
                          <button
                            onClick={() => handleAssignTech(req.id)}
                            className="w-full py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] hover:bg-emerald-400"
                          >
                            Assign Tech
                          </button>
                        </div>
                      ) : (
                        <div className="pt-2 text-[10px] text-slate-500 italic">Awaiting technician assignment...</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column C: IN PROGRESS */}
            <div className="space-y-4">
              <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-center justify-between border-l-4 border-l-purple-500">
                <span className="text-xs font-bold text-slate-200">In Progress / Assigned</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  {columns.TechnicianAssigned.length + columns.InProgress.length}
                </span>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {columns.TechnicianAssigned.length === 0 && columns.InProgress.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-600">No active work in progress.</div>
                ) : (
                  <>
                    {/* Tech Assigned but not started */}
                    {columns.TechnicianAssigned.map((req) => (
                      <div key={req.id} className="p-4 border border-slate-800 bg-slate-950/40 rounded-xl space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border bg-blue-500/5 text-blue-400 border-blue-500/10">
                              Tech Assigned
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">{req.asset?.assetTag}</span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-200 line-clamp-1">{req.asset?.name}</h4>
                          <span className="block text-[10px] text-slate-400 mt-1 font-semibold">Tech: {req.technicianAssignedId}</span>
                        </div>
                        <button
                          onClick={() => handleStartWork(req.id)}
                          className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-[10px]"
                        >
                          Start Repair Work
                        </button>
                      </div>
                    ))}

                    {/* Work In Progress */}
                    {columns.InProgress.map((req) => (
                      <div key={req.id} className="p-4 border border-slate-800 bg-slate-950/40 rounded-xl space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border bg-purple-500/5 text-purple-400 border-purple-500/10">
                              Repair In Progress
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">{req.asset?.assetTag}</span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-200 line-clamp-1">{req.asset?.name}</h4>
                          <span className="block text-[10px] text-slate-400 mt-1 font-semibold">Tech: {req.technicianAssignedId}</span>
                        </div>
                        <button
                          onClick={() => handleResolve(req.id)}
                          className="w-full py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] hover:bg-emerald-400"
                        >
                          Resolve & Set Available
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Column D: COMPLETED / RESOLVED */}
            <div className="space-y-4">
              <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-center justify-between border-l-4 border-l-emerald-500">
                <span className="text-xs font-bold text-slate-200">Resolved / Logs</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">{columns.Resolved.length}</span>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {columns.Resolved.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-600">No resolved requests.</div>
                ) : (
                  columns.Resolved.map((req) => (
                    <div key={req.id} className="p-4 border border-slate-850 bg-slate-950/20 rounded-xl opacity-60">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border bg-emerald-500/5 text-emerald-400 border-emerald-500/10">
                          Resolved
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{req.asset?.assetTag}</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-350 line-clamp-1">{req.asset?.name}</h4>
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{req.issueDescription}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
