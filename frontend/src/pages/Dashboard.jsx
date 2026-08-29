import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  Clock, 
  Pill, 
  ShoppingCart, 
  Truck, 
  ArrowUpRight, 
  Receipt, 
  Eye, 
  Sparkles,
  PackageCheck
} from 'lucide-react';
import { api } from '../api/client';
import ReceiptModal from '../components/ReceiptModal';

export default function Dashboard({ setCurrentPage }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/dashboard');
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const viewSaleDetails = async (saleId) => {
    try {
      const res = await api.get(`/sales/${saleId}`);
      if (res.success) {
        setSelectedSale(res.data);
      }
    } catch (err) {
      alert('Failed to load invoice details');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading Real-time Pharmacy Metrics...
      </div>
    );
  }

  const kpis = [
    {
      title: "Today's Revenue",
      value: `Rs. ${(data?.today_sales || 0).toLocaleString()}`,
      sub: `${data?.today_invoices || 0} Invoices today`,
      icon: DollarSign,
      color: '#0ea5e9',
      bgLight: 'rgba(14, 165, 233, 0.12)'
    },
    {
      title: "Monthly Sales",
      value: `Rs. ${(data?.month_sales || 0).toLocaleString()}`,
      sub: `Purchases: Rs. ${(data?.month_purchases || 0).toLocaleString()}`,
      icon: TrendingUp,
      color: '#10b981',
      bgLight: 'rgba(16, 185, 129, 0.12)'
    },
    {
      title: "Stock Valuation",
      value: `Rs. ${(data?.stock_retail_value || 0).toLocaleString()}`,
      sub: `Cost: Rs. ${(data?.stock_purchase_value || 0).toLocaleString()}`,
      icon: PackageCheck,
      color: '#8b5cf6',
      bgLight: 'rgba(139, 92, 246, 0.12)'
    },
    {
      title: "Low Stock Alert",
      value: `${data?.low_stock_count || 0} Items`,
      sub: 'Require replenishment',
      icon: AlertTriangle,
      color: '#f59e0b',
      bgLight: 'rgba(245, 158, 11, 0.12)',
      onClick: () => setCurrentPage('inventory')
    },
    {
      title: "Expiring Soon",
      value: `${data?.expiring_soon_count || 0} Batches`,
      sub: 'Within next 90 days',
      icon: Clock,
      color: '#ef4444',
      bgLight: 'rgba(239, 68, 68, 0.12)',
      onClick: () => setCurrentPage('inventory')
    }
  ];

  // Calculate max for 7-day trend chart
  const trend = data?.daily_trend || [];
  const maxSale = Math.max(...trend.map(t => t.sales), 1000);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Quick Action Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        padding: '1.25rem',
        borderRadius: 'var(--radius-lg)',
        background: 'linear-gradient(90deg, rgba(14, 165, 233, 0.15), rgba(16, 185, 129, 0.1))',
        border: '1px solid rgba(56, 189, 248, 0.25)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(14, 165, 233, 0.4)'
          }}>
            <Sparkles size={22} color="#fff" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc' }}>Quick Pharmacy Terminal</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Ready for instant customer billing and inventory management</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => setCurrentPage('pos')}>
            <ShoppingCart size={17} />
            <span>Open POS Billing (F1)</span>
          </button>
          <button className="btn btn-success" onClick={() => setCurrentPage('purchases')}>
            <Truck size={17} />
            <span>Record GRN Purchase</span>
          </button>
          <button className="btn btn-secondary" onClick={() => setCurrentPage('medicines')}>
            <Pill size={17} />
            <span>Medicine Master</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1.25rem'
      }}>
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div 
              key={idx} 
              className="glass-card" 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                cursor: kpi.onClick ? 'pointer' : 'default'
              }}
              onClick={kpi.onClick}
            >
              <div style={{
                width: '50px',
                height: '50px',
                borderRadius: '14px',
                background: kpi.bgLight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Icon size={26} color={kpi.color} />
              </div>
              <div style={{ overflow: 'hidden' }}>
                <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  {kpi.title}
                </p>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc', margin: '0.15rem 0' }}>
                  {kpi.value}
                </h3>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {kpi.sub}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: 7-Day Trend Chart & Urgent Low Stock Widget */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Sales Trend Chart */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>Daily Revenue Trend</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sales volume for past 7 days</p>
            </div>
            <span className="badge badge-primary">Past 7 Days</span>
          </div>

          <div style={{ flex: 1, minHeight: '180px', display: 'flex', alignItems: 'flex-end', gap: '0.75rem', padding: '1rem 0 0.5rem 0' }}>
            {trend.length === 0 ? (
              <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No recent sales recorded yet today
              </div>
            ) : (
              trend.map((day, i) => {
                const heightPercent = Math.max(15, (day.sales / maxSale) * 100);
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#38bdf8' }}>
                      Rs. {day.sales > 999 ? `${(day.sales / 1000).toFixed(1)}k` : day.sales}
                    </span>
                    <div style={{
                      width: '100%',
                      maxWidth: '36px',
                      height: `${heightPercent}%`,
                      background: 'linear-gradient(180deg, #0ea5e9 0%, rgba(14, 165, 233, 0.2) 100%)',
                      borderRadius: '6px 6px 0 0',
                      transition: 'height 0.4s ease'
                    }}></div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      {day.date ? day.date.slice(5) : `D${i+1}`}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Low Stock Urgent Items */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>Critical Stock Alerts</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Items below threshold (&le;10 units)</p>
            </div>
            <button className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }} onClick={() => setCurrentPage('inventory')}>
              View All
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {(data?.low_stock_items || []).length === 0 ? (
              <p style={{ color: '#10b981', fontSize: '0.85rem', textAlign: 'center', padding: '1rem' }}>
                All medicines are sufficiently stocked!
              </p>
            ) : (
              data.low_stock_items.map((item) => (
                <div 
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div>
                    <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc' }}>{item.name}</p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Rack: {item.rack_location || 'N/A'} • {item.generic_name || 'N/A'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="badge badge-danger">
                      {item.total_stock} left
                    </span>
                    <button 
                      className="btn btn-primary" 
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                      onClick={() => setCurrentPage('purchases')}
                    >
                      Reorder
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Sales Table */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>Recent Invoices</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Latest customer checkout transactions</p>
          </div>
          <button className="btn btn-secondary" onClick={() => setCurrentPage('reports')}>
            View Reports
          </button>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Customer</th>
                <th>Payment Mode</th>
                <th>Status</th>
                <th>Net Total</th>
                <th>Date / Time</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recent_sales || []).map((sale) => (
                <tr key={sale.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8' }}>
                    {sale.invoice_number}
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {sale.customer_name || 'Walk-in'}
                  </td>
                  <td style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                    {sale.payment_method}
                  </td>
                  <td>
                    <span className={`badge ${sale.payment_status === 'paid' ? 'badge-success' : 'badge-warning'}`}>
                      {sale.payment_status}
                    </span>
                  </td>
                  <td style={{ fontWeight: 700, color: '#f8fafc' }}>
                    Rs. {Number(sale.net_amount).toLocaleString()}
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(sale.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td>
                    <button 
                      className="btn-icon" 
                      title="View & Print Receipt"
                      onClick={() => viewSaleDetails(sale.id)}
                    >
                      <Receipt size={16} color="#38bdf8" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Modal */}
      {selectedSale && (
        <ReceiptModal sale={selectedSale} onClose={() => setSelectedSale(null)} />
      )}
    </div>
  );
}
