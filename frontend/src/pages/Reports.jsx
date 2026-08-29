import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Calendar, 
  TrendingUp, 
  DollarSign, 
  Percent, 
  Printer, 
  Download,
  ShoppingBag,
  Truck,
  ArrowUpRight
} from 'lucide-react';
import { api } from '../api/client';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('pl'); // pl, sales, purchases, top_meds
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [plData, setPlData] = useState(null);
  const [salesReport, setSalesReport] = useState(null);
  const [purchaseReport, setPurchaseReport] = useState(null);
  const [topMeds, setTopMeds] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const query = `from_date=${fromDate}&to_date=${toDate}`;

      if (activeTab === 'pl') {
        const res = await api.get(`/reports/profit-loss?${query}`);
        if (res.success) setPlData(res.data);
      } else if (activeTab === 'sales') {
        const res = await api.get(`/reports/sales?${query}`);
        if (res.success) setSalesReport(res.data);
      } else if (activeTab === 'purchases') {
        const res = await api.get(`/reports/purchases?${query}`);
        if (res.success) setPurchaseReport(res.data);
      } else if (activeTab === 'top_meds') {
        const res = await api.get('/reports/top-medicines');
        if (res.success) setTopMeds(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [activeTab, fromDate, toDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Filter and Tab Selector */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button 
            className={`btn ${activeTab === 'pl' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('pl')}
          >
            <TrendingUp size={16} />
            <span>Profit & Loss</span>
          </button>
          <button 
            className={`btn ${activeTab === 'sales' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('sales')}
          >
            <ShoppingBag size={16} />
            <span>Sales Report</span>
          </button>
          <button 
            className={`btn ${activeTab === 'purchases' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('purchases')}
          >
            <Truck size={16} />
            <span>Purchase Report</span>
          </button>
          <button 
            className={`btn ${activeTab === 'top_meds' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('top_meds')}
          >
            <BarChart3 size={16} />
            <span>Top Medicines</span>
          </button>
        </div>

        {/* Date Filter */}
        {activeTab !== 'top_meds' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={16} color="var(--text-muted)" />
            <input
              type="date"
              className="form-input"
              style={{ width: '140px', padding: '0.35rem 0.5rem' }}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <span style={{ color: 'var(--text-muted)' }}>to</span>
            <input
              type="date"
              className="form-input"
              style={{ width: '140px', padding: '0.35rem 0.5rem' }}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
            <button className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem' }} onClick={fetchReports}>
              Apply
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Profit & Loss Statement */}
      {activeTab === 'pl' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
            <div className="glass-card">
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>TOTAL REVENUE</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#38bdf8', margin: '0.25rem 0' }}>
                Rs. {Number(plData?.total_revenue || 0).toLocaleString()}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Net of customer discounts</p>
            </div>

            <div className="glass-card">
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>COST OF GOODS (COGS)</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', margin: '0.25rem 0' }}>
                Rs. {Number(plData?.cogs || 0).toLocaleString()}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Inventory purchase cost</p>
            </div>

            <div className="glass-card" style={{ borderColor: 'rgba(16, 185, 129, 0.4)' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#10b981' }}>GROSS PROFIT</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10b981', margin: '0.25rem 0' }}>
                Rs. {Number(plData?.gross_profit || 0).toLocaleString()}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Revenue minus COGS</p>
            </div>

            <div className="glass-card">
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>PROFIT MARGIN</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b', margin: '0.25rem 0' }}>
                {plData?.profit_margin_percent || 0}%
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gross profit percentage</p>
            </div>
          </div>

          <div className="glass-card" style={{ maxWidth: '650px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              Income Statement Summary
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Gross Pharmacy Sales:</span>
                <span style={{ fontWeight: 700 }}>Rs. {((plData?.total_revenue || 0) + (plData?.discounts_given || 0)).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ef4444' }}>
                <span>Less: Total Discounts Given:</span>
                <span>- Rs. {(plData?.discounts_given || 0).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                <span>Net Sales Revenue:</span>
                <span style={{ color: '#38bdf8' }}>Rs. {(plData?.total_revenue || 0).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Cost of Goods Sold (Purchase Cost):</span>
                <span>- Rs. {(plData?.cogs || 0).toLocaleString()}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '1.1rem',
                borderTop: '2px solid var(--border-color)',
                paddingTop: '0.75rem',
                color: '#10b981'
              }}>
                <span>ESTIMATED NET GROSS PROFIT:</span>
                <span>Rs. {(plData?.gross_profit || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Sales Invoices Report */}
      {activeTab === 'sales' && (
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Invoices: <strong>{salesReport?.summary?.total_orders || 0}</strong></span>
              <span style={{ margin: '0 0.75rem', color: 'var(--border-light)' }}>|</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Net Sales: <strong>Rs. {Number(salesReport?.summary?.net_sales || 0).toLocaleString()}</strong></span>
            </div>
            <button className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }} onClick={() => window.print()}>
              <Printer size={15} />
              Print Report
            </button>
          </div>

          <div className="table-container" style={{ border: 'none' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Gross</th>
                  <th>Discount</th>
                  <th>Net Total</th>
                  <th>Cashier</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {(salesReport?.sales || []).map(s => (
                  <tr key={s.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8' }}>{s.invoice_number}</td>
                    <td>{s.customer_name || 'Walk-in'}</td>
                    <td><span className="badge badge-primary">{s.payment_method}</span></td>
                    <td>Rs. {s.total_amount}</td>
                    <td style={{ color: '#f59e0b' }}>Rs. {s.discount_amount}</td>
                    <td style={{ fontWeight: 700, color: '#10b981' }}>Rs. {s.net_amount}</td>
                    <td>{s.cashier_name || 'Admin'}</td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(s.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Purchase Report */}
      {activeTab === 'purchases' && (
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Purchases: <strong>{purchaseReport?.summary?.total_orders || 0}</strong></span>
              <span style={{ margin: '0 0.75rem', color: 'var(--border-light)' }}>|</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Net Cost: <strong>Rs. {Number(purchaseReport?.summary?.net_purchases || 0).toLocaleString()}</strong></span>
            </div>
            <button className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }} onClick={() => window.print()}>
              <Printer size={15} />
              Print Report
            </button>
          </div>

          <div className="table-container" style={{ border: 'none' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>GRN Invoice #</th>
                  <th>Supplier</th>
                  <th>Total Amount</th>
                  <th>Paid Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {(purchaseReport?.purchases || []).map(p => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8' }}>{p.invoice_number}</td>
                    <td>{p.supplier_name}</td>
                    <td style={{ fontWeight: 700 }}>Rs. {p.net_amount}</td>
                    <td style={{ color: '#10b981' }}>Rs. {p.paid_amount}</td>
                    <td><span className="badge badge-success">{p.payment_status}</span></td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Top Selling Medicines */}
      {activeTab === 'top_meds' && (
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Medicine Name</th>
                  <th>Total Units Sold</th>
                  <th>Revenue Generated</th>
                </tr>
              </thead>
              <tbody>
                {topMeds.map((med, idx) => (
                  <tr key={med.medicine_id}>
                    <td style={{ fontWeight: 800, color: idx < 3 ? '#f59e0b' : 'var(--text-muted)' }}>
                      #{idx + 1}
                    </td>
                    <td style={{ fontWeight: 700, color: '#f8fafc' }}>
                      {med.medicine_name}
                    </td>
                    <td>
                      <span className="badge badge-primary">
                        {med.total_units_sold} units
                      </span>
                    </td>
                    <td style={{ fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                      Rs. {Number(med.total_revenue).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
