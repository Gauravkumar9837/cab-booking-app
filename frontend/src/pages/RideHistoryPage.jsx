import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { rideAPI } from '../services/api';
import { Link } from 'react-router-dom';
import { FaArrowLeft, FaMapMarkerAlt, FaStar } from 'react-icons/fa';

export default function RideHistoryPage() {
  const { user } = useAuth();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadHistory();
  }, [page]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const fetchFn = user?.role === 'RIDER' ? rideAPI.getRiderHistory : rideAPI.getDriverHistory;
      const { data } = await fetchFn(page, 10);
      setRides(data.content || []);
      setTotalPages(data.totalPages || 0);
    } catch (err) {
      console.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      RIDE_COMPLETED: 'bg-green-500/20 text-green-400',
      CANCELLED: 'bg-red-500/20 text-red-400',
      PAYMENT_COMPLETED: 'bg-emerald-500/20 text-emerald-400',
    };
    return map[status] || 'bg-gray-500/20 text-gray-400';
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Link to={user?.role === 'RIDER' ? '/rider' : '/driver'} className="text-gray-400 hover:text-white">
            <FaArrowLeft />
          </Link>
          <h1 className="font-bold text-lg">Ride History</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-yellow-400"></div>
          </div>
        ) : rides.length === 0 ? (
          <div className="text-center py-16 text-gray-500">No ride history found</div>
        ) : (
          <div className="space-y-4">
            {rides.map(ride => (
              <div key={ride.id} className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs text-gray-400">Ride #{ride.id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusBadge(ride.status)}`}>
                    {ride.status?.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="space-y-2 mb-3">
                  <div className="flex items-start gap-2 text-sm">
                    <FaMapMarkerAlt className="text-green-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-300">{ride.pickupAddress}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <FaMapMarkerAlt className="text-red-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-300">{ride.dropoffAddress}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">{new Date(ride.createdAt).toLocaleDateString()}</span>
                  <span className="font-bold text-yellow-400">${(ride.finalFare || ride.estimatedFare)?.toFixed(2)}</span>
                </div>
                {ride.rating && (
                  <div className="flex items-center gap-1 mt-2 text-sm text-yellow-400">
                    <FaStar /> <span>{ride.rating.ratingValue}/5</span>
                    {ride.rating.comment && <span className="text-gray-400 ml-1">"{ride.rating.comment}"</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
              className="px-4 py-2 bg-gray-800 rounded-xl text-sm disabled:opacity-50">Previous</button>
            <span className="px-4 py-2 text-gray-400 text-sm">{page + 1} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
              className="px-4 py-2 bg-gray-800 rounded-xl text-sm disabled:opacity-50">Next</button>
          </div>
        )}
      </main>
    </div>
  );
}
