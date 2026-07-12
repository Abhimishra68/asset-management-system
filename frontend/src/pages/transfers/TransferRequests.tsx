import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { useAuthStore } from '../../store/authStore';
import { Link } from 'react-router-dom';
import { 
  ArrowLeftRight, 
  Search, 
  Filter, 
  Check, 
  X, 
  Clock, 
  CheckCircle2, 
  XCircle,
  FileText,
  User,
  Package
} from 'lucide-react';

export const TransferRequests: React.FC = () => {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/assets/transfers');
      setRequests(data || []);
      setFilteredRequests(data || []);
    } catch (err: any) {
      console.error('Failed to fetch transfers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransfers();
  }, []);

  useEffect(() => {
    let result = requests;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(r => 
        (r.asset?.name || '').toLowerCase().includes(term) ||
        (r.asset?.assetTag || '').toLowerCase().includes(term) ||
        (r.fromHolder?.name || '').toLowerCase().includes(term) ||
        (r.toHolder?.name || '').toLowerCase().includes(term)
      );
    }

    if (statusFilter !== 'All') {
      result = result.filter(r => r.status === statusFilter);
    }

    setFilteredRequests(result);
  }, [searchTerm, statusFilter, requests]);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    setActionError(null);
    setActionSuccess(null);
    try {
      await apiFetch(`/assets/transfers/${id}/${action}`, {
        method: 'POST',
      });
      setActionSuccess(`Transfer request ${action}d successfully.`);
      fetchTransfers();
    } catch (err: any) {
      setActionError(err.message || `Failed to ${action} request.`);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-3.5 h-3.5" /> Pending Approval
          </span>
        );
      case 'Approved':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            <ArrowLeftRight className="w-6 h-6 text-indigo-500" />
            Transfer Requests
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage administrative asset transfers between department departments and employees.
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2">
          <XCircle className="w-4 h-4" /> {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {actionSuccess}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by asset tag, asset name, or holder name..."
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Requested">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">
          Loading transfer requests...
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="p-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl text-center text-slate-500 text-sm flex flex-col items-center gap-3">
          <ArrowLeftRight className="w-8 h-8 text-slate-700" />
          No transfer requests found matching the filters.
        </div>
      ) : (
        <div className="bg-slate-900/20 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                  <th className="p-4">Asset Details</th>
                  <th className="p-4">From Holder</th>
                  <th className="p-4">To Holder</th>
                  <th className="p-4">Requested By</th>
                  <th className="p-4">Requested Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-900/35 transition-colors">
                    <td className="p-4">
                      {req.asset ? (
                        <Link to={`/assets/${req.asset.id}`} className="block group">
                          <span className="text-sm font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">
                            {req.asset.name}
                          </span>
                          <span className="block text-[10px] text-slate-500 mt-0.5">
                            Tag: {req.asset.assetTag}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-sm text-slate-500">Deleted Asset</span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-300">
                      {req.fromHolder ? (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          <div>
                            <span className="block font-medium">{req.fromHolder.name}</span>
                            <span className="block text-[9px] text-slate-500">{req.fromHolder.email}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">System / Unknown</span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-300">
                      {req.toHolder ? (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          <div>
                            <span className="block font-medium">{req.toHolder.name}</span>
                            <span className="block text-[9px] text-slate-500">{req.toHolder.email}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">System / Unknown</span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-300">
                      {req.requestedByUser ? (
                        <div>
                          <span className="block font-medium text-slate-300">{req.requestedByUser.name}</span>
                          <span className="block text-[9px] text-slate-500">{req.requestedByUser.email}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500">System / Unknown</span>
                      )}
                    </td>
                    <td className="p-4 text-xs text-slate-400">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      {getStatusBadge(req.status)}
                    </td>
                    <td className="p-4 text-right">
                      {req.status === 'Requested' ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleAction(req.id, 'approve')}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/20 transition-colors"
                            title="Approve & Reallocate"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleAction(req.id, 'reject')}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/25 border border-rose-500/20 transition-colors"
                            title="Reject Request"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">No actions</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
