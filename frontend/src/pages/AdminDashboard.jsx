import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';
import { FaCar, FaUsers, FaMoneyBill, FaChartBar, FaSignOutAlt, FaCheck, FaTimes, FaUserCheck } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const TABS = ['Overview', 'Users', 'Drivers', 'Rides', 'Approvals'];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'Overview') {
        const { data } = await adminAPI.getStats();
        setStats(data);
      } else if (activeTab === 'Users') {
        const { data } = await adminAPI.getUsers();
        setUsers(data);
      } else if (activeTab === 'Drivers') {
        const { data } = await adminAPI.getDrivers();
        setDrivers(data);
      } else if (activeTab === 'Rides') {
        const { data } = await adminAPI.getRides();
        setRides(data);
      } else if (activeTab === 'Approvals') {
        const { data } = await adminAPI.getPendingDrivers();
        setPendingDrivers(data);
      }
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      await adminAPI.toggleUserStatus(userId);
      toast.success('User status updated');
      loadData();
    } catch { toast.error('Failed to update user'); }
  };

  const handleApproveDriver = async (driverId) => {
    try {
      await adminAPI.approveDriver(driverId);
      toast.success('Driver approved!');
      loadData();
    } catch { toast.error('Failed to approve driver'); }
  };

  const handleRejectDriver = async (driverId) => {
    try {
      await adminAPI.rejectDriver(driverId);
      toast.success('Driver rejected');
      loadData();
    } catch { toast.error('Failed to reject driver'); }
  };

  const chartData = [
    { name: 'Mon', rides: 45 }, { name: 'Tue', rides: 62 },
    { name: 'Wed', rides: 78 }, { name: 'Thu', rides: 55 },
    { name: 'Fri', rides: 90 }, { name: 'Sat', rides: 110 },
    { name: 'Sun', rides: 85 },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center">
              <FaChartBar className="text-gray-900" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Admin Dashboard</h1>
              <p className="text-xs text-gray-400">CabBooking Control Panel</p>
            </div>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-2 text-gray-400 hover:text-red-400 transition-colors text-sm">
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all ${
                activeTab === tab ? 'bg-yellow-400 text-gray-900' : 'bg-gray-900 text-gray-400 hover:bg-gray-800'
              }`}>
              {tab} {tab === 'Approvals' && pendingDrivers.length > 0 && (
                <span className="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pendingDrivers.length}</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-yellow-400"></div>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'Overview' && stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard icon={<FaUsers className="text-blue-400" />} label="Total Users" value={stats.totalUsers} />
                  <StatCard icon={<FaCar className="text-green-400" />} label="Total Drivers" value={stats.totalDrivers} />
                  <StatCard icon={<FaCar className="text-yellow-400" />} label="Total Rides" value={stats.totalRides} />
                  <StatCard icon={<FaMoneyBill className="text-emerald-400" />} label="Revenue" value={`$${stats.totalRevenue?.toFixed(2) || '0.00'}`} />
                </div>

                <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
                  <h3 className="font-semibold mb-4">Rides This Week</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="name" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" />
                      <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      <Bar dataKey="rides" fill="#facc15" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {stats.pendingApprovals > 0 && (
                  <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-2xl p-4 flex items-center gap-3">
                    <FaUserCheck className="text-yellow-400 text-xl" />
                    <div>
                      <p className="font-medium">{stats.pendingApprovals} driver(s) pending approval</p>
                      <button onClick={() => setActiveTab('Approvals')} className="text-sm text-yellow-400 hover:underline">
                        Review now →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'Users' && (
              <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      {['ID', 'Name', 'Email', 'Role', 'Status', 'Action'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs text-gray-400 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-gray-800/50">
                        <td className="py-3 px-4 text-sm text-gray-400">#{u.id}</td>
                        <td className="py-3 px-4 text-sm">{u.fullName}</td>
                        <td className="py-3 px-4 text-sm text-gray-400">{u.email}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            u.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' :
                            u.role === 'DRIVER' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-green-500/20 text-green-400'
                          }`}>{u.role}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${u.isActive ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {u.role !== 'ADMIN' && (
                            <button onClick={() => handleToggleUser(u.id)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                                u.isActive ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                              }`}>
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Drivers Tab */}
            {activeTab === 'Drivers' && (
              <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      {['Driver', 'Vehicle', 'License', 'Status', 'Rating', 'Rides'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs text-gray-400 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {drivers.map(d => (
                      <tr key={d.id} className="hover:bg-gray-800/50">
                        <td className="py-3 px-4 text-sm">{d.user?.fullName}</td>
                        <td className="py-3 px-4 text-sm text-gray-400">{d.vehicleModel} ({d.vehiclePlateNumber})</td>
                        <td className="py-3 px-4 text-sm text-gray-400">{d.licenseNumber}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            d.status === 'AVAILABLE' ? 'bg-green-500/20 text-green-400' :
                            d.status === 'ON_TRIP' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>{d.status}</span>
                        </td>
                        <td className="py-3 px-4 text-sm text-yellow-400">⭐ {d.averageRating?.toFixed(1)}</td>
                        <td className="py-3 px-4 text-sm">{d.totalRides}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Approvals Tab */}
            {activeTab === 'Approvals' && (
              <div className="space-y-4">
                {pendingDrivers.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">No pending approvals</div>
                ) : pendingDrivers.map(d => (
                  <div key={d.id} className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{d.user?.fullName}</h3>
                        <p className="text-sm text-gray-400">{d.user?.email}</p>
                        <div className="mt-2 space-y-1 text-sm text-gray-400">
                          <p>🚗 {d.vehicleColor} {d.vehicleModel} ({d.vehicleYear})</p>
                          <p>🔢 Plate: {d.vehiclePlateNumber}</p>
                          <p>📋 License: {d.licenseNumber}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleApproveDriver(d.id)}
                          className="flex items-center gap-1.5 bg-green-500 hover:bg-green-400 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
                          <FaCheck /> Approve
                        </button>
                        <button onClick={() => handleRejectDriver(d.id)}
                          className="flex items-center gap-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-xl text-sm font-medium transition-colors">
                          <FaTimes /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Rides Tab */}
            {activeTab === 'Rides' && (
              <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      {['ID', 'Rider', 'Pickup', 'Dropoff', 'Status', 'Fare'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs text-gray-400 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {rides.map(r => (
                      <tr key={r.id} className="hover:bg-gray-800/50">
                        <td className="py-3 px-4 text-sm text-gray-400">#{r.id}</td>
                        <td className="py-3 px-4 text-sm">{r.rider?.fullName}</td>
                        <td className="py-3 px-4 text-sm text-gray-400 max-w-xs truncate">{r.pickupAddress}</td>
                        <td className="py-3 px-4 text-sm text-gray-400 max-w-xs truncate">{r.dropoffAddress}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            r.status === 'RIDE_COMPLETED' ? 'bg-green-500/20 text-green-400' :
                            r.status === 'CANCELLED' ? 'bg-red-500/20 text-red-400' :
                            'bg-blue-500/20 text-blue-400'
                          }`}>{r.status?.replace('_', ' ')}</span>
                        </td>
                        <td className="py-3 px-4 text-sm text-yellow-400 font-medium">${r.estimatedFare?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{label}</p>
    </div>
  );
}
