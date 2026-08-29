import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Edit, 
  Phone, 
  MapPin, 
  DollarSign, 
  X, 
  Receipt,
  UserCheck
} from 'lucide-react';
import { api } from '../api/client';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCust, setEditingCust] = useState(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payCust, setPayCust] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    credit_limit: 0,
    balance: 0
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/customers?search=${encodeURIComponent(search)}`);
      if (res.success) setCustomers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleOpenAdd = () => {
    setEditingCust(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      credit_limit: 5000,
      balance: 0
    });
    setError('');
    setShowModal(true);
  };

  const handleOpenEdit = (c) => {
    setEditingCust(c);
    setFormData({
      name: c.name,
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      city: c.city || '',
      credit_limit: c.credit_limit || 0,
      balance: c.balance || 0
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Customer name is required');
      return;
    }

    try {
      if (editingCust) {
        await api.put(`/customers/${editingCust.id}`, formData);
      } else {
        await api.post('/customers', formData);
      }
      setShowModal(false);
      fetchCustomers();
    } catch (err) {
      setError(err.message || 'Failed to save customer');
    }
  };

  const handleCollectPayment = async (e) => {
    e.preventDefault();
    if (!payAmount || parseFloat(payAmount) <= 0) return;
    try {
      await api.post(`/customers/${payCust.id}/payment`, { amount: parseFloat(payAmount) });
      setShowPayModal(false);
      fetchCustomers();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header and Actions */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="search-box" style={{ flex: 1, minWidth: '280px' }}>
          <Search size={18} />
          <input
            type="text"
            className="form-input"
            placeholder="Search customers by name, phone number, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={18} />
          <span>New Customer Account</span>
        </button>
      </div>

      {/* Customers Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone Number</th>
                <th>City / Address</th>
                <th>Invoices Count</th>
                <th>Credit Limit</th>
                <th>Receivable Due (Khata)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading customer directory...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#f8fafc' }}>{c.name}</div>
                      {c.email && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{c.email}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Phone size={13} color="#38bdf8" />
                        <span>{c.phone || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                        <MapPin size={13} />
                        <span>{c.city || c.address || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-primary">{c.total_invoices || 0} Bills</span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>
                        Rs. {Number(c.credit_limit || 0).toLocaleString()}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 800, color: c.balance > 0 ? '#f59e0b' : '#10b981', fontFamily: 'var(--font-mono)' }}>
                        Rs. {Number(c.balance).toLocaleString()}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        {c.balance > 0 && (
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', color: '#10b981' }}
                            onClick={() => { setPayCust(c); setPayAmount(c.balance); setShowPayModal(true); }}
                            title="Collect Due Payment"
                          >
                            <DollarSign size={13} />
                            Collect
                          </button>
                        )}
                        <button className="btn-icon" onClick={() => handleOpenEdit(c)} title="Edit Customer">
                          <Edit size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {editingCust ? 'Edit Customer' : 'Add New Customer'}
              </h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {error && (
                  <div style={{ padding: '0.6rem 1rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Haji Muhammad Ali"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="0312-3456789"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="customer@email.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Lahore"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Home or workplace address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Credit Limit (Rs.)</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="5000"
                      value={formData.credit_limit}
                      onChange={(e) => setFormData({ ...formData, credit_limit: e.target.value })}
                    />
                  </div>

                  {!editingCust && (
                    <div className="form-group">
                      <label className="form-label">Opening Due Balance (Rs.)</label>
                      <input
                        type="number"
                        className="form-input"
                        placeholder="0"
                        value={formData.balance}
                        onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCust ? 'Save Changes' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collect Payment Modal */}
      {showPayModal && payCust && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal-content" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Collect Customer Khata Payment</h3>
              <button className="btn-icon" onClick={() => setShowPayModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCollectPayment}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '0.9rem' }}>
                  Customer: <strong>{payCust.name}</strong>
                </p>
                <p style={{ fontSize: '0.85rem', color: '#f59e0b' }}>
                  Total Due Khata Balance: <strong>Rs. {payCust.balance}</strong>
                </p>
                <div className="form-group">
                  <label className="form-label">Received Amount (Rs.)</label>
                  <input
                    type="number"
                    className="form-input"
                    max={payCust.balance}
                    min="1"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Record Received Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
