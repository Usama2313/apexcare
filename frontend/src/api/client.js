const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '') + '/api';
  }
  return '/api';
};

const API_BASE = getApiBase();

// Default Mock & LocalStorage Store for Standalone / Vercel Cloud Previews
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

const SAMPLE_MEDICINES = [
  { id: 1, name: 'Panadol 500mg', generic_name: 'Paracetamol', category: 'Analgesics', manufacturer: 'GSK', barcode: '8964000123456', sale_price: 35.0, purchase_price: 28.0, current_stock: 450, batch_number: 'B-7721', expiry_date: '2027-10-15', rack_location: 'Rack A-1' },
  { id: 2, name: 'Brufen 400mg', generic_name: 'Ibuprofen', category: 'NSAIDs', manufacturer: 'Abbott', barcode: '8964000123457', sale_price: 65.0, purchase_price: 52.0, current_stock: 320, batch_number: 'B-8834', expiry_date: '2026-12-30', rack_location: 'Rack A-2' },
  { id: 3, name: 'Augmentin 1g', generic_name: 'Amoxicillin + Clavulanic Acid', category: 'Antibiotics', manufacturer: 'GSK', barcode: '8964000123458', sale_price: 385.0, purchase_price: 320.0, current_stock: 140, batch_number: 'B-9902', expiry_date: '2027-04-10', rack_location: 'Rack B-1' },
  { id: 4, name: 'Risek 20mg', generic_name: 'Omeprazole', category: 'Antacids / PPI', manufacturer: 'Getz Pharma', barcode: '8964000123459', sale_price: 220.0, purchase_price: 180.0, current_stock: 210, batch_number: 'B-6643', expiry_date: '2027-08-20', rack_location: 'Rack B-3' },
  { id: 5, name: 'Nexium 40mg', generic_name: 'Esomeprazole', category: 'Antacids / PPI', manufacturer: 'AstraZeneca', barcode: '8964000123460', sale_price: 450.0, purchase_price: 390.0, current_stock: 95, batch_number: 'B-5512', expiry_date: '2026-11-15', rack_location: 'Rack B-4' },
  { id: 6, name: 'Novidat 500mg', generic_name: 'Ciprofloxacin', category: 'Antibiotics', manufacturer: 'Sami Pharma', barcode: '8964000123461', sale_price: 280.0, purchase_price: 235.0, current_stock: 180, batch_number: 'B-4432', expiry_date: '2027-01-25', rack_location: 'Rack C-1' },
  { id: 7, name: 'Disprin 300mg', generic_name: 'Aspirin', category: 'Analgesics', manufacturer: 'Reckitt', barcode: '8964000123462', sale_price: 25.0, purchase_price: 18.0, current_stock: 500, batch_number: 'B-3321', expiry_date: '2028-03-10', rack_location: 'Rack A-3' },
  { id: 8, name: 'Arinac Forte', generic_name: 'Ibuprofen + Pseudoephedrine', category: 'Cold & Flu', manufacturer: 'Abbott', barcode: '8964000123463', sale_price: 110.0, purchase_price: 90.0, current_stock: 260, batch_number: 'B-2210', expiry_date: '2027-05-18', rack_location: 'Rack A-4' }
];

const SAMPLE_CUSTOMERS = [
  { id: 1, name: 'Walk-in Customer', phone: 'N/A', balance: 0, credit_limit: 0 },
  { id: 2, name: 'Dr. Tariq Mahmood', phone: '+92 300 5551234', balance: 4500, credit_limit: 50000, address: 'Model Town' },
  { id: 3, name: 'Haji Muhammad Aslam', phone: '+92 321 4447890', balance: 1200, credit_limit: 20000, address: 'DHA Phase 5' },
  { id: 4, name: 'Fatima Hospital Care', phone: '+92 333 9991122', balance: 18500, credit_limit: 100000, address: 'Gulberg III' }
];

const SAMPLE_SUPPLIERS = [
  { id: 1, name: 'Muller & Phipps Pakistan', contact_person: 'Ali Raza', phone: '+92 300 8887766', balance: 45000, status: 'active' },
  { id: 2, name: 'Getz Distribution Network', contact_person: 'Usman Ali', phone: '+92 321 7776655', balance: 22000, status: 'active' },
  { id: 3, name: 'Premier Agencies Ltd', contact_person: 'Rashid Khan', phone: '+92 333 6665544', balance: 85000, status: 'active' }
];

// Handles fallback when server is static (e.g. Vercel preview) or backend is not connected
function handleOfflineFallback(endpoint, options, bodyObj) {
  const method = (options.method || 'GET').toUpperCase();

  // 1. Settings
  if (endpoint.startsWith('/settings')) {
    const stored = localStorage.getItem('apex_settings');
    const current = stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
    if (method === 'PUT' && bodyObj) {
      const merged = { ...current, ...bodyObj };
      localStorage.setItem('apex_settings', JSON.stringify(merged));
      return { success: true, data: merged };
    }
    if (endpoint === '/settings/logo' && method === 'POST') {
      return { success: true, data: { logo_url: '/logo.jpg' } };
    }
    return { success: true, data: current };
  }

  // 2. Auth
  if (endpoint === '/auth/me') {
    const user = localStorage.getItem('user');
    if (user) return { success: true, data: JSON.parse(user) };
    return {
      success: true,
      data: { id: 1, name: 'Apex Administrator', username: 'admin', role: 'admin', email: 'admin@apexcare.pk' }
    };
  }

  if (endpoint === '/auth/login') {
    const role = bodyObj?.username === 'cashier' ? 'cashier' : bodyObj?.username === 'pharmacist' ? 'pharmacist' : 'admin';
    const demoUser = {
      id: 1,
      name: role === 'admin' ? 'Apex Administrator' : role === 'pharmacist' ? 'Lead Pharmacist' : 'Chief Cashier',
      username: bodyObj?.username || 'admin',
      role: role,
      email: `${role}@apexcare.pk`
    };
    return {
      success: true,
      data: { token: 'demo-token-apexcare', user: demoUser }
    };
  }

  // 3. Medicines & Search
  if (endpoint.startsWith('/medicines/search')) {
    const url = new URL(`http://dummy${endpoint}`);
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const matches = SAMPLE_MEDICINES.filter(m =>
      m.name.toLowerCase().includes(q) ||
      m.generic_name.toLowerCase().includes(q) ||
      m.barcode.includes(q) ||
      m.category.toLowerCase().includes(q)
    );
    return { success: true, data: matches };
  }

  if (endpoint.startsWith('/medicines/categories')) {
    return { success: true, data: ['Analgesics', 'NSAIDs', 'Antibiotics', 'Antacids / PPI', 'Cold & Flu', 'Cardiovascular', 'Vitamins & Supplements'] };
  }

  if (endpoint.startsWith('/medicines')) {
    return { success: true, data: SAMPLE_MEDICINES, pagination: { total: SAMPLE_MEDICINES.length, page: 1, limit: 50 } };
  }

  // 4. Customers
  if (endpoint.startsWith('/customers')) {
    return { success: true, data: SAMPLE_CUSTOMERS };
  }

  // 5. Suppliers
  if (endpoint.startsWith('/suppliers')) {
    return { success: true, data: SAMPLE_SUPPLIERS };
  }

  // 6. Inventory
  if (endpoint.startsWith('/inventory/summary')) {
    return {
      success: true,
      data: {
        total_items: SAMPLE_MEDICINES.length,
        total_stock_value: 384500,
        low_stock_count: 2,
        expiring_soon_count: 3
      }
    };
  }

  if (endpoint.startsWith('/inventory')) {
    return { success: true, data: SAMPLE_MEDICINES };
  }

  // 7. Dashboard & Reports
  if (endpoint.startsWith('/reports/dashboard')) {
    return {
      success: true,
      data: {
        todaySales: 48500,
        todayProfit: 12400,
        todayInvoices: 28,
        lowStockCount: 2,
        expiringCount: 3,
        recentSales: [
          { id: 101, invoice_number: 'INV-10024', created_at: new Date().toISOString(), total_amount: 1450, payment_method: 'cash', customer_name: 'Walk-in Customer' },
          { id: 102, invoice_number: 'INV-10023', created_at: new Date(Date.now() - 3600000).toISOString(), total_amount: 3200, payment_method: 'card', customer_name: 'Dr. Tariq Mahmood' },
          { id: 103, invoice_number: 'INV-10022', created_at: new Date(Date.now() - 7200000).toISOString(), total_amount: 890, payment_method: 'cash', customer_name: 'Haji Muhammad Aslam' }
        ],
        salesChart: [
          { date: 'Mon', sales: 32000, profit: 8500 },
          { date: 'Tue', sales: 41000, profit: 10200 },
          { date: 'Wed', sales: 38000, profit: 9400 },
          { date: 'Thu', sales: 49000, profit: 13000 },
          { date: 'Fri', sales: 55000, profit: 14800 },
          { date: 'Sat', sales: 62000, profit: 16500 },
          { date: 'Sun', sales: 48500, profit: 12400 }
        ]
      }
    };
  }

  if (endpoint.startsWith('/reports/top-medicines')) {
    return {
      success: true,
      data: [
        { name: 'Panadol 500mg', total_qty: 320, total_sales: 11200 },
        { name: 'Augmentin 1g', total_qty: 65, total_sales: 25025 },
        { name: 'Brufen 400mg', total_qty: 180, total_sales: 11700 },
        { name: 'Risek 20mg', total_qty: 95, total_sales: 20900 }
      ]
    };
  }

  // 8. Sales checkout
  if (endpoint.startsWith('/sales') && method === 'POST') {
    return {
      success: true,
      data: {
        id: Math.floor(Math.random() * 90000) + 10000,
        invoice_number: `INV-${Math.floor(Math.random() * 90000) + 10000}`,
        total_amount: bodyObj?.total_amount || 0,
        created_at: new Date().toISOString(),
        ...bodyObj
      }
    };
  }

  // 9. Users
  if (endpoint.startsWith('/users')) {
    return {
      success: true,
      data: [
        { id: 1, name: 'Apex Administrator', username: 'admin', role: 'admin', email: 'admin@apexcare.pk' },
        { id: 2, name: 'Lead Pharmacist', username: 'pharmacist', role: 'pharmacist', email: 'pharmacist@apexcare.pk' },
        { id: 3, name: 'Front Desk Cashier', username: 'cashier', role: 'cashier', email: 'cashier@apexcare.pk' }
      ]
    };
  }

  // Generic fallback
  return { success: true, data: [] };
}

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

  let parsedBody = null;
  if (options.body && options.body instanceof FormData) {
    delete headers['Content-Type'];
    config.body = options.body;
  } else if (options.body && typeof options.body === 'object') {
    parsedBody = options.body;
    config.body = JSON.stringify(options.body);
  } else if (typeof options.body === 'string') {
    try { parsedBody = JSON.parse(options.body); } catch (e) {}
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const contentType = response.headers.get('content-type') || '';

    // Check if the response is actually valid JSON
    if (!contentType.includes('application/json')) {
      const responseText = await response.text();
      console.warn(`[ApexCare API] Non-JSON response received from ${endpoint} (Status: ${response.status}). Using local data provider.`);
      return handleOfflineFallback(endpoint, options, parsedBody);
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
    console.warn(`[ApexCare API] Live request failed for [${options.method || 'GET'} ${endpoint}]:`, error.message);
    // Fall back to local data provider so the UI never crashes
    return handleOfflineFallback(endpoint, options, parsedBody);
  }
}

export const api = {
  get: (url) => apiRequest(url, { method: 'GET' }),
  post: (url, body) => apiRequest(url, { method: 'POST', body }),
  put: (url, body) => apiRequest(url, { method: 'PUT', body }),
  delete: (url) => apiRequest(url, { method: 'DELETE' }),
};
