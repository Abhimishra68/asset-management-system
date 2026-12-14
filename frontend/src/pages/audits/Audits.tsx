import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { useAuthStore } from '../../store/authStore';
import { AuditCycleStatus, AuditResult, Role } from '@assetflow/shared';
import { 
  ClipboardList, 
  Plus, 
  Users, 
  Check, 
  AlertTriangle, 
  Lock, 
  Search, 
  ChevronRight, 
  CheckCircle,
  XCircle,
  HelpCircle,
  FileText
} from 'lucide-react';

export const Audits: React.FC = () => {
  const { user } = useAuthStore();
  const [cycles, setCycles] = useState<any[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [cycleDetails, setCycleDetails] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  // Discrepancy report
  const [discrepancies, setDiscrepancies] = useState<any[]>([]);

  // Create Form State
  const [scopeDeptId, setScopeDeptId] = useState('');
  const [scopeLoc, setScopeLoc] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [createSuccess, setCreateSuccess] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Assign Auditors State
  const [assignedAuditorIds, setAssignedAuditorIds] = useState<string[]>([]);
  const [auditorSearch, setAuditorSearch] = useState('');
  const [assignSuccess, setAssignSuccess] = useState(false);

  // Notifications
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const showMsg = (text: string, isError = false) => {
    setMsg({ text, isError });
    setTimeout(() => setMsg(null), 4000);
  };

  const fetchCycles = async () => {
    try {
      const data = await apiFetch('/audit-cycles');
      setCycles(data || []);
      if (data && data.length > 0 && !selectedCycleId) {
        setSelectedCycleId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCycleDetails = async (id: string) => {
    try {
      const data = await apiFetch(`/audit-cycles/${id}`);
      setCycleDetails(data);
      if (data && data.assignments) {
        setAssignedAuditorIds(data.assignments.map((a: any) => a.auditorId));
      }
      // Fetch discrepancy report
      const rep = await apiFetch(`/audit-cycles/${id}/discrepancy-report`);
      setDiscrepancies(rep || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStaticData = async () => {
    try {
      const depts = await apiFetch('/org/departments');
      setDepartments(depts || []);
      
      const emps = await apiFetch('/org/employees');
      setEmployees(emps || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchCycles();
    fetchStaticData();
  }, []);

  useEffect(() => {
    if (selectedCycleId) {
      fetchCycleDetails(selectedCycleId);
    }
  }, [selectedCycleId]);

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(false);

    try {
      const data = await apiFetch('/audit-cycles', {
        method: 'POST',
        body: JSON.stringify({
          scopeDepartmentId: scopeDeptId || undefined,
          scopeLocation: scopeLoc || undefined,
          dateRangeStart: new Date(startDate).toISOString(),
          dateRangeEnd: new Date(endDate).toISOString(),
        }),
      });

      setCreateSuccess(true);
      setScopeDeptId('');
      setScopeLoc('');
      setStartDate('');
      setEndDate('');
      fetchCycles();
      setSelectedCycleId(data.id);
    } catch (err: any) {
      setCreateError(err.message || 'Scope matched 0 assets or inputs are invalid.');
    }
  };

  const handleAssignAuditors = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCycleId) return;

    try {
      const updatedDetails = await apiFetch(`/audit-cycles/${selectedCycleId}/assign-auditors`, {
        method: 'POST',
        body: JSON.stringify({ auditorIds: assignedAuditorIds }),
      });
      setAssignSuccess(true);
      setCycleDetails(updatedDetails);
      setTimeout(() => setAssignSuccess(false), 3500);
    } catch (e: any) {
      showMsg(e.message || 'Assignment failed', true);
    }
  };

  const toggleAuditor = (id: string) => {
    setAssignedAuditorIds(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const handleMarkRecord = async (recordId: string, result: AuditResult) => {
    if (!selectedCycleId) return;
    try {
      await apiFetch(`/audit-cycles/records/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify({ result }),
      });
      fetchCycleDetails(selectedCycleId);
    } catch (e: any) {
      showMsg(e.message || 'Update failed. Are you an assigned auditor for this cycle?', true);
    }
  };

  const handleCloseCycle = async () => {
    if (!selectedCycleId) return;
    if (!window.confirm('WARNING: Closing the cycle will lock all record evaluations and instantly flag all confirmed missing assets as "Lost". This cannot be undone. Proceed?')) {
      return;
    }

    try {
      await apiFetch(`/audit-cycles/${selectedCycleId}/close`, { method: 'POST' });
      showMsg('Audit cycle closed. Statuses locked.');
      fetchCycles();
      fetchCycleDetails(selectedCycleId);
    } catch (e: any) {
      showMsg(e.message || 'Closure failed', true);
    }
  };

  const isAdmin = user?.role === Role.Admin;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight">Structured Audit Cycles</h2>
        <p className="text-sm text-slate-400">Initiate verification sweeps, assign field auditors, and lock verified asset inventory counts.</p>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl border text-sm font-medium ${
          msg.isError ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create Cycle & Cycles list */}
        <div className="space-y-6 lg:col-span-1">
          {/* Create Audit Form (Admin only) */}
          {isAdmin && (
            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
              <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide flex items-center gap-2">
                <Plus size={16} className="text-emerald-400" /> Start Audit Cycle
              </span>

              <form onSubmit={handleCreateCycle} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Scope Department (Optional)</label>
                  <select
                    value={scopeDeptId}
                    onChange={(e) => setScopeDeptId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  >
                    <option value="">All Departments</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Scope Location (Optional)</label>
                  <input
                    type="text"
                    value={scopeLoc}
                    onChange={(e) => setScopeLoc(e.target.value)}
                    placeholder="e.g. HQ Room 102"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 text-sm focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 text-sm focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-sm transition-all animate-pulse"
                >
                  Generate Cycle Sweeps
                </button>
              </form>

              {createSuccess && (
                <div className="p-3 border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs">
                  Cycle scope assets cataloged! Selected cycle is now active.
                </div>
              )}

              {createError && (
                <div className="p-3 border border-red-500/20 bg-red-500/10 text-red-400 rounded-xl text-xs">
                  {createError}
                </div>
              )}
            </div>
          )}

          {/* Cycles lists */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Audit Sweeps List</span>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {cycles.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-600">No audit sweeps created yet.</div>
              ) : (
                cycles.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCycleId(c.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      selectedCycleId === c.id
                        ? 'border-emerald-500/40 bg-emerald-500/5 text-slate-100'
                        : 'border-slate-800 bg-slate-950/20 text-slate-400 hover:text-slate-255'
                    }`}
                  >
                    <div>
                      <span className="block text-xs font-bold text-slate-200">
                        {c.scopeLocation ? `Loc: ${c.scopeLocation}` : 'Org-Wide Sweep'}
                      </span>
                      <span className="block text-[10px] text-slate-500 mt-1">
                        Dates: {new Date(c.dateRangeStart).toLocaleDateString()} - {new Date(c.dateRangeEnd).toLocaleDateString()}
                      </span>
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                      c.status === AuditCycleStatus.Open ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Columns: Checklist & Discrepancies details */}
        <div className="lg:col-span-2 space-y-6">
          {cycleDetails ? (
            <>
              {/* Assignments (Admins only) */}
              {isAdmin && cycleDetails.status === AuditCycleStatus.Open && (
                <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide flex items-center gap-2">
                      <Users size={16} className="text-emerald-400" /> Assign Auditor Staff
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">
                      {assignedAuditorIds.length} Selected
                    </span>
                  </div>

                  {/* List of currently assigned auditor names */}
                  <div className="flex flex-wrap gap-2 pb-2">
                    {cycleDetails.assignments && cycleDetails.assignments.length > 0 ? (
                      cycleDetails.assignments.map((a: any) => (
                        <span key={a.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {a.auditor?.name || 'Loading...'}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-amber-500 bg-amber-500/5 px-2.5 py-1 rounded-lg border border-amber-500/10 block w-full text-center">
                        ⚠️ No auditors assigned yet. Active verification will be disabled.
                      </span>
                    )}
                  </div>

                  {/* Search and Checkbox Selector */}
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search employee directory to assign..."
                        className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                        value={auditorSearch}
                        onChange={(e) => setAuditorSearch(e.target.value)}
                      />
                    </div>

                    <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                      <div className="max-h-[150px] overflow-y-auto divide-y divide-slate-900/60 p-2 space-y-1">
                        {employees
                          .filter(emp => 
                            emp.name.toLowerCase().includes(auditorSearch.toLowerCase()) ||
                            emp.email.toLowerCase().includes(auditorSearch.toLowerCase())
                          )
                          .map((emp) => {
                            const isChecked = assignedAuditorIds.includes(emp.id);
                            return (
                              <div 
                                key={emp.id}
                                onClick={() => toggleAuditor(emp.id)}
                                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-900/50 cursor-pointer transition-colors"
                              >
                                <div className="flex items-center gap-2">
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                                    isChecked 
                                      ? 'bg-emerald-500 border-emerald-500 text-slate-950' 
                                      : 'border-slate-700 bg-slate-950'
                                  }`}>
                                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                  </div>
                                  <div>
                                    <span className="block text-xs font-bold text-slate-200">{emp.name}</span>
                                    <span className="block text-[9px] text-slate-500">{emp.email} • {emp.role}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleAssignAuditors} className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAssignedAuditorIds([])}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                    >
                      Clear Selection
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold transition-all"
                    >
                      Sync & Save Auditors
                    </button>
                  </form>
                  {assignSuccess && (
                    <span className="block text-[10px] text-emerald-400 font-medium text-center">Auditors synced successfully!</span>
                  )}
                </div>
              )}

              {/* Checklist */}
              <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-850 pb-3">
                  <div>
                    <span className="text-md font-bold text-slate-200">Asset Verification Check</span>
                    <span className="block text-[10px] text-slate-500">Tap status to mark item evaluations</span>
                  </div>
                  {isAdmin && cycleDetails.status === AuditCycleStatus.Open && (
                    <button
                      onClick={handleCloseCycle}
                      className="px-3.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-bold hover:bg-red-500/20 transition-all flex items-center gap-1.5"
                    >
                      <Lock size={12} /> Lock & Close Cycle
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {cycleDetails.records.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-500">No scoped items in this cycle.</div>
                  ) : (
                    cycleDetails.records.map((rec: any) => (
                      <div key={rec.id} className="p-3.5 bg-slate-950/40 border border-slate-805 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-200">{rec.asset?.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono">({rec.asset?.assetTag})</span>
                          </div>
                          <span className="text-[10px] text-slate-400">Condition: {rec.asset?.condition || 'Good'} • Loc: {rec.asset?.location || 'HQ'}</span>
                        </div>

                        {cycleDetails.status === AuditCycleStatus.Open ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleMarkRecord(rec.id, AuditResult.Verified)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                rec.result === AuditResult.Verified
                                  ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                                  : 'bg-transparent border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Verified
                            </button>
                            <button
                              onClick={() => handleMarkRecord(rec.id, AuditResult.Missing)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                rec.result === AuditResult.Missing
                                  ? 'bg-red-500/20 border-red-500/30 text-red-400'
                                  : 'bg-transparent border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Missing
                            </button>
                            <button
                              onClick={() => handleMarkRecord(rec.id, AuditResult.Damaged)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                rec.result === AuditResult.Damaged
                                  ? 'bg-amber-500/20 border-amber-500/30 text-amber-400'
                                  : 'bg-transparent border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Damaged
                            </button>
                          </div>
                        ) : (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            rec.result === AuditResult.Verified ? 'text-emerald-400 bg-emerald-500/10' :
                            rec.result === AuditResult.Missing ? 'text-red-400 bg-red-500/10' :
                            rec.result === AuditResult.Damaged ? 'text-amber-400 bg-amber-500/10' : 'text-slate-500 bg-slate-850'
                          }`}>
                            Locked: {rec.result || 'Pending'}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Discrepancy report */}
              <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
                <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide flex items-center gap-2">
                  <AlertTriangle size={16} className="text-red-400" /> Discrepancy Report
                </span>
                <div className="space-y-2">
                  {discrepancies.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                      No discrepancies flagged in this cycle.
                    </div>
                  ) : (
                    discrepancies.map(d => (
                      <div key={d.id} className="p-3 bg-slate-950/20 border border-slate-850 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-350">{d.asset?.name}</span>
                          <span className="block text-[10px] text-slate-500 font-mono mt-0.5">{d.asset?.assetTag}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded font-bold uppercase text-[9px] ${
                          d.result === AuditResult.Missing ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                        }`}>
                          {d.result}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl text-slate-500">
              Select or generate an active audit sweep to begin inventory checklist reviews.
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
