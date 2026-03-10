import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FaCar, FaUser, FaEnvelope, FaLock, FaPhone } from 'react-icons/fa';

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', phoneNumber: '', role: 'RIDER'
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      toast.success('Account created successfully!');
      if (user.role === 'RIDER') navigate('/rider');
      else navigate('/driver');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-400 rounded-2xl mb-4">
            <FaCar className="text-gray-900 text-2xl" />
          </div>
          <h1 className="text-3xl font-bold text-white">Join CabBooking</h1>
          <p className="text-gray-400 mt-1">Create your account today</p>
        </div>

        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6">Create Account</h2>

          {/* Role Selector */}
          <div className="flex gap-3 mb-6">
            {['RIDER', 'DRIVER'].map(role => (
              <button
                key={role}
                type="button"
                onClick={() => setForm({ ...form, role })}
                className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${
                  form.role === role
                    ? 'bg-yellow-400 text-gray-900'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {role === 'RIDER' ? '🧑 Rider' : '🚖 Driver'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField icon={<FaUser />} name="fullName" placeholder="Full Name" value={form.fullName} onChange={handleChange} />
            <InputField icon={<FaEnvelope />} name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
            <InputField icon={<FaLock />} name="password" type="password" placeholder="Password (min 8 chars)" value={form.password} onChange={handleChange} />
            <InputField icon={<FaPhone />} name="phoneNumber" placeholder="Phone Number" value={form.phoneNumber} onChange={handleChange} required={false} />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-yellow-400 hover:text-yellow-300 font-medium">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function InputField({ icon, name, type = 'text', placeholder, value, onChange, required = true }) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{icon}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400 transition-colors"
      />
    </div>
  );
}
