import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { BookingStatus } from '@assetflow/shared';
import { Calendar as CalendarIcon, Clock, AlertTriangle, CheckCircle, Trash2, HelpCircle } from 'lucide-react';

export const Bookings: React.FC = () => {
  const [bookableAssets, setBookableAssets] = useState<any[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  
  // Calendar Bookings
  const [bookings, setBookings] = useState<any[]>([]);
  const [calendarDate, setCalendarDate] = useState(new Date().toISOString().split('T')[0]);

  // Booking Form State
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [bookingError, setBookingError] = useState<any>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // My Bookings list
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const showMsg = (text: string, isError = false) => {
    setMsg({ text, isError });
    setTimeout(() => setMsg(null), 4000);
  };

  // Fetch bookable assets
  const fetchBookableAssets = async () => {
    try {
      const data = await apiFetch('/assets?limit=100');
      // Filter assets having isBookable = true
      const filtered = (data.data || []).filter((a: any) => a.isBookable);
      setBookableAssets(filtered);
      if (filtered.length > 0) {
        setSelectedAssetId(filtered[0].id);
      }
    } catch (e: any) {
      showMsg('Failed to load bookable assets', true);
    }
  };

  // Fetch Calendar Bookings for selected asset
  const fetchCalendar = async () => {
    if (!selectedAssetId) return;
    try {
      // Fetch bookings for the selected date window (around calendarDate)
      const start = `${calendarDate}T00:00:00Z`;
      const end = `${calendarDate}T23:59:59Z`;
      const data = await apiFetch(`/bookings/resource/${selectedAssetId}/calendar?start=${start}&end=${end}`);
      setBookings(data || []);
    } catch (e: any) {
      console.error(e);
    }
  };

  // Fetch user's bookings
  const fetchMyBookings = async () => {
    try {
      const data = await apiFetch('/bookings/my');
      setMyBookings(data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBookableAssets();
    fetchMyBookings();
  }, []);

  useEffect(() => {
    fetchCalendar();
  }, [selectedAssetId, calendarDate]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingSuccess(false);

    const startISO = `${calendarDate}T${startTime}:00Z`;
    const endISO = `${calendarDate}T${endTime}:00Z`;

    try {
      setLoading(true);
      await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          resourceAssetId: selectedAssetId,
          startTime: startISO,
          endTime: endISO,
        }),
      });

      setBookingSuccess(true);
      setStartTime('');
      setEndTime('');
      fetchCalendar();
      fetchMyBookings();
      setTimeout(() => setBookingSuccess(false), 3000);
    } catch (err: any) {
      // Parse 409 conflict
      try {
        const parsed = JSON.parse(err.message);
        if (parsed.conflict) {
          setBookingError(parsed);
        } else {
          setBookingError({ message: err.message });
        }
      } catch {
        setBookingError({ message: err.message || 'Booking overlaps with an existing slot.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (id: string) => {
    try {
      await apiFetch(`/bookings/${id}/cancel`, {
        method: 'POST',
      });
      showMsg('Booking cancelled successfully');
      fetchMyBookings();
      fetchCalendar();
    } catch (e: any) {
      showMsg(e.message || 'Failed to cancel booking', true);
    }
  };

  const selectedAsset = bookableAssets.find(a => a.id === selectedAssetId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight">Resource Bookings</h2>
        <p className="text-sm text-slate-400">Reserve shared meeting rooms, laptops, or corporate vehicles with instant overlap validation.</p>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl border text-sm font-medium ${
          msg.isError ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Reservation panel */}
        <div className="space-y-6 lg:col-span-1">
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Reserve Slot</span>

            <form onSubmit={handleCreateBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Resource</label>
                <select
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                >
                  {bookableAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>{asset.name} ({asset.assetTag})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Reservation Date</label>
                <input
                  type="date"
                  value={calendarDate}
                  onChange={(e) => setCalendarDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !selectedAssetId}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-40 text-sm transition-all"
              >
                {loading ? 'Validating...' : 'Book Resource'}
              </button>
            </form>

            {/* Success notification */}
            {bookingSuccess && (
              <div className="p-3 border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle size={14} />
                <span>Booking confirmed successfully!</span>
              </div>
            )}

            {/* Conflict display */}
            {bookingError && (
              <div className="p-4 border border-red-500/20 bg-red-500/10 text-red-400 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle size={14} />
                  <span>Overlap Conflict Detected!</span>
                </div>
                <p className="text-slate-350">{bookingError.message}</p>
                {bookingError.conflictingRange && (
                  <div className="pt-2 border-t border-red-500/10 flex flex-col gap-1 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-300">Conflicting time range:</span>
                    <span>Start: {new Date(bookingError.conflictingRange.start).toLocaleTimeString()}</span>
                    <span>End: {new Date(bookingError.conflictingRange.end).toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Calendar and Scheduler representation */}
        <div className="lg:col-span-2 space-y-6">
          {/* Calendar View */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
              <div>
                <span className="text-md font-bold text-slate-200">Daily Schedule Scheduler</span>
                <span className="block text-xs text-slate-500">{selectedAsset ? `${selectedAsset.name} - ${new Date(calendarDate).toLocaleDateString()}` : '—'}</span>
              </div>
              <CalendarIcon size={18} className="text-slate-500" />
            </div>

            {/* Scheduler Slots representation (Hours 08:00 - 18:00) */}
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-2">
              {bookings.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl text-xs text-slate-500">
                  No reservations for this resource on selected date. All slots available!
                </div>
              ) : (
                bookings.map((booking) => {
                  const sTime = new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const eTime = new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={booking.id} className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded bg-amber-500/5 text-amber-400 border border-amber-500/10">
                          <Clock size={14} />
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-200">{sTime} - {eTime}</span>
                          <span className="block text-[10px] text-slate-500">Status: {booking.status}</span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold border border-slate-700">Reserved</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* User's Bookings */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">My Resource Reservations</span>
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/20">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-3">Resource</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Time slot</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {myBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-500">You haven't reserved any resources.</td>
                    </tr>
                  ) : (
                    myBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-900/30">
                        <td className="px-6 py-4 font-medium text-slate-200">{b.asset?.name}</td>
                        <td className="px-6 py-4 text-slate-400">{new Date(b.startTime).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-slate-350">
                          {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                          {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            b.status === BookingStatus.Upcoming ? 'bg-blue-500/10 text-blue-400' :
                            b.status === BookingStatus.Ongoing ? 'bg-amber-500/10 text-amber-400' :
                            b.status === BookingStatus.Completed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {b.status === BookingStatus.Upcoming && (
                            <button
                              onClick={() => handleCancelBooking(b.id)}
                              className="text-red-400 hover:text-red-300 transition-all flex items-center gap-1 ml-auto text-xs font-semibold"
                            >
                              <Trash2 size={12} /> Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
