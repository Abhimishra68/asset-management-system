import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../utils/api';
import { AssetStatus, Role, Status } from '@assetflow/shared';
import { useAuthStore } from '../../store/authStore';
import { ArrowLeft, Tag, QrCode, MapPin, Calendar, Wrench, ShieldAlert, Award, FileText, CheckCircle, RefreshCw } from 'lucide-react';

export const AssetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [asset, setAsset] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Allocation Modal State
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [holderType, setHolderType] = useState('Employee');
  const [holderId, setHolderId] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [allocateError, setAllocateError] = useState<string | null>(null);
  
  // Conflict Modal State
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictData, setConflictData] = useState<any>(null);

  // Return Modal State
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnNotes, setReturnNotes] = useState('');
  
  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferToId, setTransferToId] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  // General Notification
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const showMsg = (text: string, isError = false) => {
    setMsg({ text, isError });
    setTimeout(() => setMsg(null), 4000);
  };

  const loadAssetDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const assetData = await apiFetch(`/assets/${id}`);
      setAsset(assetData);
      
      const historyData = await apiFetch(`/assets/${id}/history`);
      setHistory(historyData || []);
    } catch (e: any) {
      setError(e.message || 'Failed to load asset details');
    } finally {
      setLoading(false);
    }
  };

  const loadHolders = async () => {
    try {
      const empData = await apiFetch('/org/employees');
      setEmployees(empData || []);
      const deptData = await apiFetch('/org/departments');
      setDepartments(deptData || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAssetDetails();
    loadHolders();
  }, [id]);

  // Handle allocation submission
  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAllocateError(null);
    try {
      await apiFetch(`/assets/${id}/allocate`, {
        method: 'POST',
        body: JSON.stringify({
          holderType,
          holderId,
          expectedReturnDate: expectedReturnDate || undefined,
        }),
      });
      showMsg('Asset allocated successfully');
      setShowAllocateModal(false);
      setHolderId('');
      setExpectedReturnDate('');
      loadAssetDetails();
    } catch (err: any) {
      // Check for 409 conflict
      if (err.message.includes('conflict') || err.message.includes('allocated')) {
        setConflictData({
          currentHolder: 'Department / Employee',
          assetId: id
        });
        setShowAllocateModal(false);
        setShowConflictModal(true);
      } else {
        setAllocateError(err.message || 'Allocation failed');
      }
    }
  };

  // Handle return submission
  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/assets/${id}/return`, {
        method: 'POST',
        body: JSON.stringify({
          conditionCheckinNotes: returnNotes,
        }),
      });
      showMsg('Asset returned successfully');
      setShowReturnModal(false);
      setReturnNotes('');
      loadAssetDetails();
    } catch (err: any) {
      showMsg(err.message || 'Return failed', true);
    }
  };

  // Handle transfer request submission
  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    try {
      await apiFetch(`/assets/${id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({
          toHolderId: transferToId,
        }),
      });
      showMsg('Transfer request submitted successfully');
      setShowTransferModal(false);
      setTransferToId('');
      loadAssetDetails();
    } catch (err: any) {
      setTransferError(err.message || 'Transfer failed');
    }
  };

  // Admin/Manager manual status change complies with state machine
  const handleStatusChange = async (targetStatus: AssetStatus) => {
    try {
      await apiFetch(`/assets/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: targetStatus }),
      });
      showMsg(`Status updated to ${targetStatus}`);
      loadAssetDetails();
    } catch (err: any) {
      showMsg(err.message || 'Status transition failed', true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="animate-spin text-emerald-400">
          <RefreshCw size={24} />
        </div>
        <span className="text-sm text-slate-500">Loading details...</span>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="p-6 border border-red-500/20 bg-red-500/10 rounded-2xl text-red-400 max-w-lg mx-auto text-center space-y-4">
        <h3 className="text-md font-bold">Error Loading Asset</h3>
        <p className="text-sm">{error || 'Asset not found.'}</p>
        <button onClick={() => navigate('/assets')} className="text-xs text-emerald-400 font-semibold hover:underline">
          Back to Directory
        </button>
      </div>
    );
  }

  const isManagerOrAdmin = user?.role === Role.Admin || user?.role === Role.AssetManager;

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-10">
      {/* Top Navigation */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/assets')}
            className="p-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">{asset.name}</h2>
            <p className="text-sm text-slate-400">Category: {asset.category?.name}</p>
          </div>
        </div>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl border text-sm font-medium ${
          msg.isError ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: QR and Key Fields */}
        <div className="space-y-6 lg:col-span-1">
          {/* Card */}
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 shadow-lg">
            <div className="p-4 bg-white rounded-xl border border-slate-800/20">
              <QrCode size={120} className="text-slate-950" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/5 border border-emerald-500/10">
                <Tag size={10} /> {asset.assetTag}
              </span>
              <span className="block text-xs text-slate-500 pt-1">QR Code: {asset.qrCode}</span>
            </div>
          </div>

          {/* Details list */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Asset Specs</span>
            <div className="space-y-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold text-emerald-400">{asset.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Condition</span>
                <span className="text-slate-200">{asset.condition || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Serial No.</span>
                <span className="text-slate-200 font-mono">{asset.serialNumber || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span className="text-slate-200">{asset.location || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Acquisition Cost</span>
                <span className="text-slate-200">${asset.acquisitionCost || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Acquisition Date</span>
                <span className="text-slate-200">
                  {asset.acquisitionDate ? new Date(asset.acquisitionDate).toLocaleDateString() : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Custom Specifications, Actions & History */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Dynamic Specifications */}
          {asset.customFields && Object.keys(asset.customFields).length > 0 && (
            <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
              <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Category Specifications</span>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {Object.entries(asset.customFields).map(([k, v]: any) => (
                  <div key={k} className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-1">
                    <span className="block text-xs text-slate-500 font-semibold uppercase tracking-wider">{k}</span>
                    <span className="font-medium text-slate-200">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action triggers depending on status */}
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 relative overflow-hidden">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Lifecycle Action Controls</span>
            
            <div className="flex flex-wrap gap-3">
              {/* If available, show Allocate */}
              {asset.status === AssetStatus.Available && (
                <button
                  onClick={() => setShowAllocateModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-sm"
                >
                  Allocate Asset
                </button>
              )}

              {/* If allocated, show Return / Transfer */}
              {asset.status === AssetStatus.Allocated && (
                <>
                  <button
                    onClick={() => setShowReturnModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-semibold"
                  >
                    Return Asset
                  </button>
                  <button
                    onClick={() => setShowTransferModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 text-sm font-semibold"
                  >
                    Request Transfer
                  </button>
                </>
              )}

              {/* Admin/Manager Manual Transitions */}
              {isManagerOrAdmin && (
                <div className="flex items-center gap-2 border-l border-slate-800 pl-4 ml-1">
                  <span className="text-xs text-slate-500">Force Transition:</span>
                  <select
                    value={asset.status}
                    onChange={(e) => handleStatusChange(e.target.value as AssetStatus)}
                    className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-300 text-xs focus:outline-none"
                  >
                    {Object.values(AssetStatus).map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* History tab */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Asset Transaction Logs</span>
            
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="text-center text-xs py-10 text-slate-500">No transactions recorded for this asset.</div>
              ) : (
                history.map((log, idx) => (
                  <div key={idx} className="flex gap-4 p-4 border border-slate-800 bg-slate-950/20 rounded-xl items-start">
                    <div className={`p-2.5 rounded-lg border ${
                      log.type === 'Allocation' ? 'bg-blue-500/5 border-blue-500/10 text-blue-400' :
                      log.type === 'Maintenance' ? 'bg-red-500/5 border-red-500/10 text-red-400' :
                      'bg-slate-800/5 border-slate-800 text-slate-400'
                    }`}>
                      {log.type === 'Allocation' && <CheckCircle size={16} />}
                      {log.type === 'Maintenance' && <Wrench size={16} />}
                      {log.type !== 'Allocation' && log.type !== 'Maintenance' && <FileText size={16} />}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-200">{log.type} Activity</span>
                        <span className="text-[10px] text-slate-500">{new Date(log.date).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-400">{log.description}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ALLOCATE MODAL */}
      {showAllocateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white">Allocate Asset</h3>
            <p className="text-xs text-slate-400">Allocate this asset to an employee profile or a specific department.</p>

            {allocateError && (
              <div className="p-3 text-xs border border-red-500/20 bg-red-500/10 text-red-400 rounded-lg">
                {allocateError}
              </div>
            )}

            <form onSubmit={handleAllocate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Holder Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm text-slate-350 cursor-pointer">
                    <input
                      type="radio"
                      checked={holderType === 'Employee'}
                      onChange={() => { setHolderType('Employee'); setHolderId(''); }}
                      className="text-emerald-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
                    />
                    Employee
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-350 cursor-pointer">
                    <input
                      type="radio"
                      checked={holderType === 'Department'}
                      onChange={() => { setHolderType('Department'); setHolderId(''); }}
                      className="text-emerald-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
                    />
                    Department
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Recipient</label>
                <select
                  value={holderId}
                  onChange={(e) => setHolderId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                >
                  <option value="">Choose...</option>
                  {holderType === 'Employee' ? (
                    employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>{emp.name} ({emp.email})</option>
                    ))
                  ) : (
                    departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Expected Return Date (Optional)</label>
                <input
                  type="date"
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllocateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-300 font-semibold hover:bg-slate-800 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-xs"
                >
                  Confirm Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RETURN MODAL */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white">Return Asset</h3>
            <p className="text-xs text-slate-400">Mark this asset as returned to warehouse inventory.</p>

            <form onSubmit={handleReturn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Condition Notes</label>
                <textarea
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                  placeholder="e.g. Returned in excellent condition, minor scratch on bottom."
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-300 font-semibold hover:bg-slate-800 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-xs"
                >
                  Confirm Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white">Request Asset Transfer</h3>
            <p className="text-xs text-slate-400">Initiate an administrative swap request to transfer ownership.</p>

            {transferError && (
              <div className="p-3 text-xs border border-red-500/20 bg-red-500/10 text-red-400 rounded-lg">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">New Holder</label>
                <select
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                >
                  <option value="">Choose recipient...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name} ({emp.email})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-300 font-semibold hover:bg-slate-800 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-xs"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFLICT MODAL */}
      {showConflictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-2xl relative text-center">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center mx-auto border border-amber-500/10">
              <ShieldAlert size={22} />
            </div>
            <h3 className="text-lg font-bold text-white">Allocation Conflict</h3>
            <p className="text-xs text-slate-450">
              This asset is currently allocated to another holder. Would you like to request an administrative transfer instead?
            </p>

            <div className="flex justify-center gap-2 pt-4">
              <button
                type="button"
                onClick={() => setShowConflictModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-300 font-semibold hover:bg-slate-800 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConflictModal(false);
                  setShowTransferModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-xs"
              >
                Request Transfer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
