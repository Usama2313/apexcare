import React, { useState, useEffect } from 'react';
import { 
  Boxes, 
  Search, 
  AlertTriangle, 
  Clock, 
  PlusCircle, 
  Filter, 
  Sliders, 
  X, 
  CheckCircle,
  TrendingDown
} from 'lucide-react';
import { api } from '../api/client';

export default function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // all, low_stock, expiring, expired
  const [loading, setLoading] = useState(true);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    adjustment_type: 'decrease',
    quantity: 1,
    reason: 'Damaged packaging'
  });
  const [error, setError] = useState('');

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const [invRes, sumRes] = await Promise.all([
        api.get(`/inventory?search=${encodeURIComponent(search)}`),
        api.get('/inventory/summary')
      ]);

      if (invRes.success) setInventory(invRes.data);
      if (sumRes.success) setSummary(sumRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [search]);

  const filteredItems = inventory.filter(item => {
    if (filterType === 'low_stock') return item.quantity <= item.low_stock_alert;
    if (filterType === 'expiring') return item.days_to_expiry <= 90 && item.days_to_expiry >= 0;
    if (filterType === 'expired') return item.days_to_expiry < 0;
    return true;
  });

  const handleOpenAdjust = (item) => {
    setSelectedBatch(item);
    setAdjustForm({
      adjustment_type: 'decrease',
      quantity: 1,
      reason: 'Damaged packaging'
    });
    setError('');
    setShowAdjustModal(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;

    try {
      await api.post('/inventory/adjust', {
        medicine_id: selectedBatch.medicine_id,
        batch_id: selectedBatch.batch_id,
        adjustment_type: adjustForm.adjustment_type,
        quantity: parseInt(adjustForm.quantity),
        reason: adjustForm.reason
      });
      setShowAdjustModal(false);
      fetchInventory();
    } catch (err) {
      setError(err.message || 'Failed to adjust stock');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Inventory Summary Top Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div 
          className="glass-card" 
          style={{ cursor: 'pointer', borderColor: filterType === 'all' ? '#0ea5e9' : 'var(--border-color)' }}
          onClick={() => setFilterType('all')}
        >
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>TOTAL BATCHES</p>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#f8fafc' }}>{summary?.total_batches || 0}</h3>
          <p style={{ fontSize: '0.7rem', color: '#38bdf8' }}>Valuation: Rs. {(summary?.total_inventory_value || 0).toLocaleString()}</p>
        </div>

        <div 
          className="glass-card" 
          style={{ cursor: 'pointer', borderColor: filterType === 'low_stock' ? '#f59e0b' : 'var(--border-color)' }}
          onClick={() => setFilterType('low_stock')}
        >
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#f59e0b' }}>LOW STOCK ITEMS</p>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#f59e0b' }}>{summary?.low_stock_count || 0}</h3>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>&le; 10 units threshold</p>
        </div>

        <div 
          className="glass-card" 
          style={{ cursor: 'pointer', borderColor: filterType === 'expiring' ? '#38bdf8' : 'var(--border-color)' }}
          onClick={() => setFilterType('expiring')}
        >
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#38bdf8' }}>EXPIRING (90 DAYS)</p>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#38bdf8' }}>{summary?.expiring_in_90_days || 0}</h3>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Prioritize FEFO dispatch</p>
        </div>

        <div 
          className="glass-card" 
          style={{ cursor: 'pointer', borderColor: filterType === 'expired' ? '#ef4444' : 'var(--border-color)' }}
          onClick={() => setFilterType('expired')}
        >
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#ef4444' }}>EXPIRED STOCK</p>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#ef4444' }}>{summary?.expired_count || 0}</h3>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Action required</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div className="search-box" style={{ flex: 1, minWidth: '280px' }}>
          <Search size={18} />
          <input
            type="text"
            className="form-input"
            placeholder="Search inventory by medicine name or batch number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Quick Filter Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className={`btn ${filterType === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
            onClick={() => setFilterType('all')}
          >
            All Stock
          </button>
          <button 
            className={`btn ${filterType === 'low_stock' ? 'btn-warning' : 'btn-secondary'}`}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
            onClick={() => setFilterType('low_stock')}
          >
            Low Stock
          </button>
          <button 
            className={`btn ${filterType === 'expiring' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
            onClick={() => setFilterType('expiring')}
          >
            Expiring Soon
          </button>
        </div>
      </div>

      {/* Batches Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Medicine / Formula</th>
                <th>Batch #</th>
                <th>Expiry Date</th>
                <th>Stock Qty</th>
                <th>Purchase Price</th>
                <th>Sale Price</th>
                <th>Rack</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Adjustment</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading stock batches...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No inventory records found for current filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const days = Math.round(item.days_to_expiry);
                  const isExpired = days < 0;
                  const isExpiringSoon = days >= 0 && days <= 90;
                  const isLow = item.quantity <= item.low_stock_alert;

                  return (
                    <tr key={item.batch_id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#f8fafc' }}>{item.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{item.generic_name} • {item.unit}</div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8' }}>
                        {item.batch_number}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: isExpired ? '#ef4444' : isExpiringSoon ? '#f59e0b' : '#f8fafc' }}>
                          {item.expiry_date}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {isExpired ? 'Expired' : `${days} days left`}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: isLow ? '#f59e0b' : '#34d399' }}>
                          {item.quantity}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>
                        Rs. {Number(item.purchase_price).toFixed(2)}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                        Rs. {Number(item.sale_price).toFixed(2)}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>
                        {item.rack_location || '—'}
                      </td>
                      <td>
                        {isExpired ? (
                          <span className="badge badge-danger">Expired</span>
                        ) : isExpiringSoon ? (
                          <span className="badge badge-warning">Expiring Soon</span>
                        ) : isLow ? (
                          <span className="badge badge-warning">Low Stock</span>
                        ) : (
                          <span className="badge badge-success">Good</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                          onClick={() => handleOpenAdjust(item)}
                        >
                          <Sliders size={14} />
                          <span>Adjust</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {showAdjustModal && selectedBatch && (
        <div className="modal-overlay" onClick={() => setShowAdjustModal(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Adjust Stock Quantity</h3>
              <button className="btn-icon" onClick={() => setShowAdjustModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ background: 'var(--bg-input)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontWeight: 700, color: '#f8fafc' }}>{selectedBatch.name}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Batch: {selectedBatch.batch_number} • Current Stock: <strong>{selectedBatch.quantity}</strong>
                  </p>
                </div>

                {error && (
                  <div style={{ padding: '0.6rem 1rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                    {error}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Adjustment Type</label>
                  <select
                    className="form-select"
                    value={adjustForm.adjustment_type}
                    onChange={(e) => setAdjustForm({ ...adjustForm, adjustment_type: e.target.value })}
                  >
                    <option value="decrease">Decrease Stock (Damage / Breakage / Loss)</option>
                    <option value="increase">Increase Stock (Found Stock / Opening)</option>
                    <option value="return">Supplier Return (Expired Batch)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity to Adjust</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    value={adjustForm.quantity}
                    onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason / Notes</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Broken vial during transit"
                    value={adjustForm.reason}
                    onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdjustModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
