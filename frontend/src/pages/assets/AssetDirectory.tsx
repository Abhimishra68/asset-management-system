import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api';
import { AssetStatus, Role } from '@assetflow/shared';
import { Plus, Search, Filter, SlidersHorizontal, QrCode, Tag, MapPin, Package, ArrowRight, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export const AssetDirectory: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [assets, setAssets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [historyCursors, setHistoryCursors] = useState<string[]>([]);

  // Fetch Categories for Filter
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiFetch('/org/categories');
        setCategories(data);
      } catch (e: any) {
        console.error('Failed to load categories', e);
      }
    };
    fetchCategories();
  }, []);

  // Fetch Assets
  const fetchAssets = async (resetCursor = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append('limit', '8');
      if (search) params.append('search', search);
      if (selectedCategory) params.append('categoryId', selectedCategory);
      if (selectedStatus) params.append('status', selectedStatus);
      if (selectedLocation) params.append('location', selectedLocation);
      
      const activeCursor = resetCursor ? null : cursor;
      if (activeCursor) params.append('cursorId', activeCursor);

      const res = await apiFetch(`/assets?${params.toString()}`);
      setAssets(res.data || []);
      setNextCursor(res.nextCursor || null);

      if (resetCursor) {
        setCursor(null);
        setHistoryCursors([]);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets(true);
  }, [search, selectedCategory, selectedStatus, selectedLocation]);

  const handleNextPage = () => {
    if (!nextCursor) return;
    setHistoryCursors([...historyCursors, cursor || '']);
    setCursor(nextCursor);
    // Trigger fetch on cursor change
  };

  useEffect(() => {
    if (cursor !== null || historyCursors.length > 0) {
      fetchAssets(false);
    }
  }, [cursor]);

  const handlePrevPage = () => {
    if (historyCursors.length === 0) return;
    const prev = historyCursors[historyCursors.length - 1];
    setHistoryCursors(historyCursors.slice(0, -1));
    setCursor(prev || null);
  };

  const getStatusBadgeClass = (status: AssetStatus) => {
    switch (status) {
      case AssetStatus.Available:
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case AssetStatus.Allocated:
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case AssetStatus.Reserved:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case AssetStatus.UnderMaintenance:
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  const canRegister = user?.role === Role.Admin || user?.role === Role.AssetManager;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Asset Repository</h2>
          <p className="text-sm text-slate-400 font-normal mt-0.5">Browse, search, and manage hardware or resource item lifecycles.</p>
        </div>
        {canRegister && (
          <Link
            to="/assets/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold text-sm transition-all duration-200 shadow-lg shadow-emerald-500/10"
          >
            <Plus size={16} /> Register Asset
          </Link>
        )}
      </div>

      {/* Filter Options Panel */}
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center shadow-lg backdrop-blur-sm">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, tag, SN..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
          />
        </div>

        {/* Category Filter */}
        <div className="relative">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="relative">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
          >
            <option value="">All Statuses</option>
            {Object.values(AssetStatus).map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {/* Location Filter */}
        <div className="relative">
          <input
            type="text"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            placeholder="Filter location..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Assets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse bg-slate-900/40 border border-slate-800 rounded-2xl p-5 h-64 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="h-5 bg-slate-800 rounded w-1/3"></div>
                <div className="h-6 bg-slate-800 rounded w-3/4"></div>
                <div className="h-4 bg-slate-800 rounded w-1/2"></div>
              </div>
              <div className="h-8 bg-slate-800 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : assets.length === 0 ? (
        <div className="p-16 border border-slate-800 rounded-2xl text-center bg-slate-950/20 max-w-xl mx-auto space-y-4">
          <div className="w-12 h-12 bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <Package size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-md font-semibold text-slate-200">No assets found</h3>
            <p className="text-sm text-slate-500">Try modifying your filters or search terms.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-slate-900/40 border border-slate-800 hover:border-slate-700/60 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 group relative shadow-md shadow-slate-950/20"
            >
              {/* Asset Body */}
              <div className="space-y-4">
                {/* Header Tag / Status */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/5 border border-emerald-500/10">
                    <Tag size={10} /> {asset.assetTag}
                  </span>
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(asset.status)}`}>
                    {asset.status}
                  </span>
                </div>

                {/* Name & Category */}
                <div>
                  <h4 className="text-md font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-1">
                    {asset.name}
                  </h4>
                  <span className="text-xs text-slate-500">{asset.category?.name}</span>
                </div>

                {/* Location */}
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <MapPin size={12} className="text-slate-500" />
                  <span className="line-clamp-1">{asset.location || 'No Location specified'}</span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-5 border-t border-slate-800/60 mt-5">
                <button
                  onClick={() => navigate(`/assets/${asset.id}`)}
                  className="w-full py-2 px-3 rounded-xl border border-slate-800 group-hover:border-emerald-500/30 group-hover:bg-emerald-500/5 text-slate-300 group-hover:text-emerald-400 font-semibold text-xs transition-all duration-200 flex items-center justify-between"
                >
                  <span>Details & Actions</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {(historyCursors.length > 0 || nextCursor) && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-800/60">
          <button
            onClick={handlePrevPage}
            disabled={historyCursors.length === 0}
            className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition-all text-xs font-bold"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">Page {historyCursors.length + 1}</span>
          <button
            onClick={handleNextPage}
            disabled={!nextCursor}
            className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition-all text-xs font-bold"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
