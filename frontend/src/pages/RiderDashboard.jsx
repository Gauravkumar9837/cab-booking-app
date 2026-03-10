import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { rideAPI, ratingAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import toast from 'react-hot-toast';
import { FaCar, FaMapMarkerAlt, FaStar, FaHistory, FaSignOutAlt, FaTimes, FaCheck } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';

export default function RiderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeRide, setActiveRide] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    pickupAddress: '', pickupLatitude: '', pickupLongitude: '',
    dropoffAddress: '', dropoffLatitude: '', dropoffLongitude: '',
    promoCode: ''
  });
  const [loading, setLoading] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const handleWsMessage = useCallback((type, data) => {
    if (type === 'ride-update') {
      setActiveRide(prev => ({ ...prev, ...data }));
      if (data.type === 'DRIVER_ASSIGNED') {
        toast.success('🚖 Driver assigned! They are on the way.');
      } else if (data.type === 'RIDE_STARTED') {
        toast.success('🚀 Your ride has started!');
      } else if (data.type === 'RIDE_COMPLETED') {
        toast.success('✅ Ride completed!');
        setShowRating(true);
      }
    }
  }, []);

  useWebSocket(handleWsMessage);

  const handleBookRide = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await rideAPI.book({
        ...bookingForm,
        pickupLatitude: parseFloat(bookingForm.pickupLatitude),
        pickupLongitude: parseFloat(bookingForm.pickupLongitude),
        dropoffLatitude: parseFloat(bookingForm.dropoffLatitude),
        dropoffLongitude: parseFloat(bookingForm.dropoffLongitude),
      });
      setActiveRide(data);
      toast.success('Ride requested! Finding nearby drivers...');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to book ride');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    try {
      await rideAPI.cancel(activeRide.id, 'Cancelled by rider');
      setActiveRide(null);
      toast.success('Ride cancelled');
    } catch (err) {
      toast.error('Failed to cancel ride');
    }
  };

  const handleSubmitRating = async () => {
    try {
      await ratingAPI.submit({ rideId: activeRide.id, ratingValue: rating, comment });
      toast.success('Rating submitted! Thank you.');
      setShowRating(false);
      setActiveRide(null);
    } catch (err) {
      toast.error('Failed to submit rating');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      REQUESTED: 'text-yellow-400 bg-yellow-400/10',
      DRIVER_ASSIGNED: 'text-blue-400 bg-blue-400/10',
      DRIVER_EN_ROUTE: 'text-blue-400 bg-blue-400/10',
      RIDE_STARTED: 'text-green-400 bg-green-400/10',
      RIDE_COMPLETED: 'text-emerald-400 bg-emerald-400/10',
      CANCELLED: 'text-red-400 bg-red-400/10',
    };
    return colors[status] || 'text-gray-400 bg-gray-400/10';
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
              <h1 className="font-bold text-lg">CabBooking</h1>
              <p className="text-xs text-gray-400">Welcome, {user?.fullName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/history" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm">
              <FaHistory /> History
            </Link>
            <button onClick={() => { logout(); navigate('/login'); }}
              className="flex items-center gap-2 text-gray-400 hover:text-red-400 transition-colors text-sm">
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">

        {/* Active Ride Status */}
        {activeRide && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Active Ride</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(activeRide.status)}`}>
                {activeRide.status?.replace('_', ' ')}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-400 mt-1 flex-shrink-0"></div>
                <div>
                  <p className="text-xs text-gray-400">Pickup</p>
                  <p className="text-sm">{activeRide.pickupAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-red-400 mt-1 flex-shrink-0"></div>
                <div>
                  <p className="text-xs text-gray-400">Dropoff</p>
                  <p className="text-sm">{activeRide.dropoffAddress}</p>
                </div>
              </div>
            </div>

            {activeRide.driver && (
              <div className="bg-gray-800 rounded-xl p-4 mb-4">
                <p className="text-xs text-gray-400 mb-2">Your Driver</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{activeRide.driver.name}</p>
                    <p className="text-sm text-gray-400">{activeRide.driver.vehicleModel} • {activeRide.driver.vehiclePlateNumber}</p>
                  </div>
                  <div className="flex items-center gap-1 text-yellow-400">
                    <FaStar className="text-sm" />
                    <span>{activeRide.driver.rating?.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400">Estimated Fare</p>
                <p className="text-xl font-bold text-yellow-400">${activeRide.estimatedFare?.toFixed(2)}</p>
              </div>
              {['REQUESTED', 'DRIVER_ASSIGNED'].includes(activeRide.status) && (
                <button onClick={handleCancelRide}
                  className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-xl transition-colors">
                  <FaTimes /> Cancel Ride
                </button>
              )}
            </div>
          </div>
        )}

        {/* Rating Modal */}
        {showRating && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-yellow-400/30">
            <h2 className="text-lg font-semibold mb-4">Rate Your Ride</h2>
            <div className="flex gap-2 mb-4">
              {[1,2,3,4,5].map(s => (
                <button key={s} onClick={() => setRating(s)}
                  className={`text-2xl transition-transform hover:scale-110 ${s <= rating ? 'text-yellow-400' : 'text-gray-600'}`}>
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Share your experience..."
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400 mb-4"
            />
            <button onClick={handleSubmitRating}
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold py-3 rounded-xl transition-colors">
              Submit Rating
            </button>
          </div>
        )}

        {/* Book a Ride */}
        {!activeRide && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <h2 className="text-lg font-semibold mb-5">Book a Ride</h2>
            <form onSubmit={handleBookRide} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-3">
                  <label className="text-xs text-gray-400 mb-1 block">Pickup Address</label>
                  <div className="relative">
                    <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-green-400" />
                    <input
                      value={bookingForm.pickupAddress}
                      onChange={e => setBookingForm({...bookingForm, pickupAddress: e.target.value})}
                      required placeholder="Enter pickup location"
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                    />
                  </div>
                </div>
                <input value={bookingForm.pickupLatitude} onChange={e => setBookingForm({...bookingForm, pickupLatitude: e.target.value})}
                  required placeholder="Pickup Latitude" type="number" step="any"
                  className="bg-gray-800 border border-gray-700 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400" />
                <input value={bookingForm.pickupLongitude} onChange={e => setBookingForm({...bookingForm, pickupLongitude: e.target.value})}
                  required placeholder="Pickup Longitude" type="number" step="any"
                  className="bg-gray-800 border border-gray-700 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-3">
                  <label className="text-xs text-gray-400 mb-1 block">Dropoff Address</label>
                  <div className="relative">
                    <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-red-400" />
                    <input
                      value={bookingForm.dropoffAddress}
                      onChange={e => setBookingForm({...bookingForm, dropoffAddress: e.target.value})}
                      required placeholder="Enter destination"
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                    />
                  </div>
                </div>
                <input value={bookingForm.dropoffLatitude} onChange={e => setBookingForm({...bookingForm, dropoffLatitude: e.target.value})}
                  required placeholder="Dropoff Latitude" type="number" step="any"
                  className="bg-gray-800 border border-gray-700 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400" />
                <input value={bookingForm.dropoffLongitude} onChange={e => setBookingForm({...bookingForm, dropoffLongitude: e.target.value})}
                  required placeholder="Dropoff Longitude" type="number" step="any"
                  className="bg-gray-800 border border-gray-700 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400" />
              </div>

              <input value={bookingForm.promoCode} onChange={e => setBookingForm({...bookingForm, promoCode: e.target.value})}
                placeholder="Promo Code (optional)"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400" />

              <button type="submit" disabled={loading}
                className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold py-3.5 rounded-xl transition-colors disabled:opacity-50">
                {loading ? 'Finding your ride...' : '🚖 Book Ride'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
