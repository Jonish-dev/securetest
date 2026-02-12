import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

// Create an axios instance
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Request interceptor: Add Replay Protection ID
api.interceptors.request.use(
    (config) => {
        config.headers['X-Request-Id'] = uuidv4();
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: Global Error Handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Handle global errors (e.g., 401 Unauthorized, 403 Forbidden)
        if (error.response) {
            console.error(`[API Error] ${error.response.status} - ${error.response.data?.message || error.message}`);
        } else if (error.request) {
            console.error('[API Error] No response received', error.request);
        } else {
            console.error('[API Error]', error.message);
        }
        return Promise.reject(error);
    }
);

export const ApiService = {
    get: (url: string, config = {}) => api.get(url, config),
    post: (url: string, data: any, config = {}) => api.post(url, data, config),
    put: (url: string, data: any, config = {}) => api.put(url, data, config),
    delete: (url: string, config = {}) => api.delete(url, config),
};

export default api;
