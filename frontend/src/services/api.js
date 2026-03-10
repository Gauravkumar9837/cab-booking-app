import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        localStorage.setItem('accessToken', data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ======================== AUTH APIs ========================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

// ======================== RIDE APIs ========================
export const rideAPI = {
  book: (data) => api.post('/rides/book', data),
  accept: (rideId) => api.post(`/rides/${rideId}/accept`),
  start: (rideId) => api.post(`/rides/${rideId}/start`),
  complete: (rideId) => api.post(`/rides/${rideId}/complete`),
  cancel: (rideId, reason) => api.post(`/rides/${rideId}/cancel`, { reason }),
  getRiderHistory: (page = 0, size = 10) => api.get(`/rides/history/rider?page=${page}&size=${size}`),
  getDriverHistory: (page = 0, size = 10) => api.get(`/rides/history/driver?page=${page}&size=${size}`),
};

// ======================== PAYMENT APIs ========================
export const paymentAPI = {
  createIntent: (rideId) => api.post('/payments/create-intent', { rideId }),
};

// ======================== RATING APIs ========================
export const ratingAPI = {
  submit: (data) => api.post('/ratings', data),
  getDriverRatings: (driverId) => api.get(`/ratings/driver/${driverId}`),
};

// ======================== ADMIN APIs ========================
export const adminAPI = {
  getStats: () => api.get('/admin/dashboard/stats'),
  getUsers: () => api.get('/admin/users'),
  getDrivers: () => api.get('/admin/drivers'),
  getRides: () => api.get('/admin/rides'),
  toggleUserStatus: (userId) => api.patch(`/admin/users/${userId}/toggle-status`),
  approveDriver: (driverId) => api.patch(`/admin/drivers/${driverId}/approve`),
  rejectDriver: (driverId) => api.patch(`/admin/drivers/${driverId}/reject`),
  getPendingDrivers: () => api.get('/admin/drivers/pending'),
};

export default api;
