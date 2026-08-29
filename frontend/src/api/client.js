const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '') + '/api';
  }
  return '/api';
};

const API_BASE = getApiBase();

// In-memory / localStorage fallback store for standalone cloud previews (e.g. Vercel)
const DEFAULT_SETTINGS = {
  store_name: 'ApexCare Prime Pharmacy',
  store_address: 'Main Boulevard, Healthcare Plaza, Commercial Zone',
  store_phone: '+92 300 1234567 / 042-35889900',
  store_email: 'support@apexcare.pk',
  store_ntn: 'NTN-8934201-7',
  receipt_footer: 'Thank you for choosing ApexCare. Get well soon! Medicines once sold cannot be returned without original receipt within 3 days.',
  tax_percentage: '0',
  currency_symbol: 'Rs.',
  low_stock_threshold: '10',
  expiry_warning_days: '90',
  store_logo_url: '/logo.jpg',
  license_status: 'trial',
  trial_start_date: new Date().toISOString()
};

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (options.body && options.body instanceof FormData) {
    delete headers['Content-Type'];
    config.body = options.body;
  } else if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const contentType = response.headers.get('content-type') || '';

    // If server returned non-JSON (e.g. Vercel 404 HTML page "The page cannot be found")
    if (!contentType.includes('application/json')) {
      const text = await response.text();
      console.warn(`[ApexCare API] Non-JSON response received from ${endpoint}. Status: ${response.status}`);
      
      // Handle fallback gracefully for static deployment (Vercel)
      if (endpoint === '/settings') {
        const stored = localStorage.getItem('apex_settings');
        const currentSettings = stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
        if (options.method === 'PUT' && options.body) {
          const updated = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
          const merged = { ...currentSettings, ...updated };
          localStorage.setItem('apex_settings', JSON.stringify(merged));
          return { success: true, data: merged };
        }
        return { success: true, data: currentSettings };
      }

      if (endpoint === '/auth/me') {
        const user = localStorage.getItem('user');
        if (user) {
          return { success: true, data: JSON.parse(user) };
        }
        return { success: false, message: 'Not authenticated' };
      }

      if (endpoint === '/auth/login') {
        // Allow demo login on static deployment
        const bodyObj = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
        const demoUser = {
          id: 1,
          name: 'Apex Administrator',
          username: bodyObj?.username || 'admin',
          role: 'admin',
          email: 'admin@apexcare.pk'
        };
        return {
          success: true,
          data: {
            token: 'demo-token-apexcare',
            user: demoUser
          }
        };
      }

      throw new Error(`Server returned HTML instead of JSON (${response.status}). Please check VITE_API_URL or backend server.`);
    }

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, error.message);
    
    // Safety fallback for settings on network error
    if (endpoint === '/settings') {
      const stored = localStorage.getItem('apex_settings');
      return { success: true, data: stored ? JSON.parse(stored) : DEFAULT_SETTINGS };
    }
    
    throw error;
  }
}

export const api = {
  get: (url) => apiRequest(url, { method: 'GET' }),
  post: (url, body) => apiRequest(url, { method: 'POST', body }),
  put: (url, body) => apiRequest(url, { method: 'PUT', body }),
  delete: (url) => apiRequest(url, { method: 'DELETE' }),
};

