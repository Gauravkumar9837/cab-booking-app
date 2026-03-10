import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { rideAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import toast from 'react-hot-toast';
import { FaCar, FaMapMarkerAlt, FaStar, FaHistory, FaSignOutAlt, FaToggleOn, FaToggleOff, FaDollarSign } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';

export default function DriverDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState(false);
  const [pendingRides, setPendingRides] = useState([]);
  const [activeRide, setActiveRide] = useState(null);
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [totalRides, setTotalRides] = useState(0);

  const handleWsMessage = useCallback((type, data) => {
    if (type === 'ride-request' && isOnline) {
      setPendingRides(prev => {
        const exists = prev.find(r => r.rideId === data.rideId);
        if (!exists) {
          toast(`🚖 New ride request!\n${data.pickupAddress} → ${data.dropoffAddress}`, { duration: 8000 });
          return [...prev, data];
        }
        return prev;
      });
    }
  }, [isOnline]);

  const { sendDriverLocation } = useWebSocket(handleWsMessage);

  // Simulate location updates when online
  useEffect(() => {
    let interval;
    if (isOnline && navigator.geolocation) {
      interval = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          pos => sendDriverLocation(pos.coords.latitude, pos.coords.longitude),
          () => {}
        );
      }, 10000);
    }
    return () => clearInterval(interval);
  }, [isOnline, sendDriverLocation]);

  const handleAcceptRide = async (rideId) => {
    try {
      const { data } = await rideAPI.accept(rideId);
      setActiveRide(data);
      setPendingRides([]);
      toast.success('Ride accepted! Head to pickup location.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept ride');
      setPendingRides(prev => prev.filter(r => r.rideId !== rideId));
    }
  };

  const handleStartRide = async () => {
    try {
      const { data } = await rideAPI.start(activeRide.id);
      setActiveRide(data);
      toast.success('Ride started!');
    } catch (err) {
      toast.error('Failed to start ride');
    }
  };

  const handleCompleteRide = async () => {
    try {
      const { data } = await rideAPI.complete(activeRide.id);
      setTodayEarnings(prev => prev + (data.finalFare || 0));
      setTotalRides(prev => prev + 1);
      setActiveRide(null);
      toast.success(`Ride completed! Earned $${data.finalFare?.toFixed(2)}`);
    } catch (err) {
      toast.error('Failed to complete ride');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center">
              <FaCar className="text-gray-900" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Driver Dashboard</h1>
              <p className="text-xs text-gray-400">{user?.fullName}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setIsOnline(!isOnline)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
                isOnline ? 'bg-green-500/20 text-green-400' : 'bg-gray-800 text-gray-400'
              }`}>
              {isOnline ? <FaToggleOn className="text-xl" /> : <FaToggleOff className="text-xl" />}
              {isOnline ? 'Online' : 'Offline'}
            </button>
            <Link to="/history" className="text-gray-400 hover:text-white">
              <FaHistory />
            </Link>
            <button onClick={() => { logout(); navigate('/login'); }} className="text-gray-400 hover:text-red-400">
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
            <FaDollarSign className="text-yellow-400 text-xl mb-2" />
            <p className="text-2xl font-bold">${todayEarnings.toFixed(2)}</p>
            <p className="text-xs text-gray-400">Today's Earnings</p>
          </div>
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
            <FaCar className="text-blue-400 text-xl mb-2" />
            <p className="text-2xl font-bold">{totalRides}</p>
            <p className="text-xs text-gray-400">Rides Today</p>
          </div>
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
            <FaStar className="text-yellow-400 text-xl mb-2" />
            <p className="text-2xl font-bold">4.8</p>
            <p className="text-xs text-gray-400">Avg Rating</p>
          </div>
        </div>

        {/* Status Banner */}
        {!isOnline && (
          <div className="bg-gray-800/50 rounded-2xl p-6 border border-dashed border-gray-700 text-center">
            <p className="text-gray-400">You are currently offline</p>
            <p className="text-sm text-gray-500 mt-1">Toggle online to start receiving ride requests</p>
          </div>
        )}

        {/* Pending Ride Requests */}
        {isOnline && pendingRides.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">New Ride Requests</h2>
            {pendingRides.map((ride) => (
              <div key={ride.rideId} className="bg-gray-900 rounded-2xl p-5 border border-yellow-400/30">
                <div className="flex items-start justify-between mb-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-start gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-green-400 mt-1.5 flex-shrink-0"></div>
                      <div>
                        <p className="text-xs text-gray-400">Pickup</p>
                        <p className="text-sm">{ride.pickupAddress}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400 mt-1.5 flex-shrink-0"></div>
                      <div>
                        <p className="text-xs text-gray-400">Dropoff</p>
                        <p className="text-sm">{ride.dropoffAddress}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-yellow-400">${ride.estimatedFare?.toFixed(2)}</p>
                    <p className="text-xs text-gray-400">{ride.distanceKm?.toFixed(1)} km</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => handleAcceptRide(ride.rideId)}
                    className="flex-1 bg-green-500 hover:bg-green-400 text-white font-bold py-2.5 rounded-xl transition-colors">
                    ✓ Accept
                  </button>
                  <button onClick={() => setPendingRides(prev => prev.filter(r => r.rideId !== ride.rideId))}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium py-2.5 rounded-xl transition-colors">
                    ✕ Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Active Ride */}
        {activeRide && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-green-400/30">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Active Ride</h2>
              <span className="px-3 py-1 rounded-full text-sm font-medium text-green-400 bg-green-400/10">
                {activeRide.status?.replace('_', ' ')}
              </span>
            </div>

            <div className="space-y-3 mb-5">
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-400 mt-1"></div>
                <div>
                  <p className="text-xs text-gray-400">Pickup</p>
                  <p className="text-sm">{activeRide.pickupAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-red-400 mt-1"></div>
                <div>
                  <p className="text-xs text-gray-400">Dropoff</p>
                  <p className="text-sm">{activeRide.dropoffAddress}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-gray-400">Fare</p>
                <p className="text-xl font-bold text-yellow-400">${activeRide.estimatedFare?.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Distance</p>
                <p className="font-medium">{activeRide.distanceKm?.toFixed(1)} km</p>
              </div>
            </div>

            {activeRide.status === 'DRIVER_ASSIGNED' && (
              <button onClick={handleStartRide}
                className="w-full bg-blue-500 hover:bg-blue-400 text-white font-bold py-3 rounded-xl transition-colors">
                🚀 Start Ride
              </button>
            )}
            {activeRide.status === 'RIDE_STARTED' && (
              <button onClick={handleCompleteRide}
                className="w-full bg-green-500 hover:bg-green-400 text-white font-bold py-3 rounded-xl transition-colors">
                ✅ Complete Ride
              </button>
            )}
          </div>
        )}

        {isOnline && pendingRides.length === 0 && !activeRide && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaCar className="text-green-400 text-2xl" />
            </div>
            <p className="text-gray-400">You're online and ready!</p>
            <p className="text-sm text-gray-500 mt-1">Waiting for ride requests nearby...</p>
          </div>
        )}
      </main>
    </div>
  );
}
