import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  Plus, 
  Search, 
  Trash2, 
  Eye, 
  X, 
  CheckCircle, 
  Calendar,
  Building,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { api } from '../api/client';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [error, setError] = useState('');

  // Form State for new Purchase GRN
  const [formData, setFormData] = useState({
    supplier_id: '',
    invoice_number: '',
    discount_amount: 0,
    paid_amount: 0,
    payment_method: 'cash',
    notes: '',
    items: []
  });

  // Line item draft state
  const [draftItem, setDraftItem] = useState({
    medicine_id: '',
    batch_number: '',
    expiry_date: '',
    quantity: 10,
    purchase_price: 0,
    sale_price: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [purRes, supRes, medRes] = await Promise.all([
        api.get(`/purchases?search=${encodeURIComponent(search)}`),
        api.get('/suppliers?active=true'),
        api.get('/medicines?active=true')
      ]);

      if (purRes.success) setPurchases(purRes.data);
      if (supRes.success) setSuppliers(supRes.data);
      if (medRes.success) setMedicines(medRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  const handleOpenAdd = () => {
    setFormData({
      supplier_id: suppliers.length > 0 ? suppliers[0].id : '',
      invoice_number: '',
      discount_amount: 0,
      paid_amount: 0,
      payment_method: 'cash',
      notes: '',
      items: []
    });
    setDraftItem({
      medicine_id: medicines.length > 0 ? medicines[0].id : '',
      batch_number: `B-${Math.floor(1000 + Math.random() * 9000)}`,
      expiry_date: '2027-12-31',
      quantity: 50,
      purchase_price: 10,
      sale_price: 15
    });
    setError('');
    setShowModal(true);
  };

  const handleAddDraftItem = () => {
    if (!draftItem.medicine_id || !draftItem.batch_number || !draftItem.expiry_date || draftItem.quantity <= 0) {
      setError('Please fill in complete item details');
      return;
    }

    const med = medicines.find(m => m.id === parseInt(draftItem.medicine_id));
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          ...draftItem,
          medicine_name: med ? med.name : 'Medicine',
          medicine_id: parseInt(draftItem.medicine_id),
          quantity: parseInt(draftItem.quantity),
          purchase_price: parseFloat(draftItem.purchase_price),
          sale_price: parseFloat(draftItem.sale_price)
        }
      ]
    }));

    // Reset draft item with next batch number
    setDraftItem(prev => ({
      ...prev,
      batch_number: `B-${Math.floor(1000 + Math.random() * 9000)}`,
      quantity: 50
    }));
    setError('');
  };

  const handleRemoveItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const calculateGross = () => {
    return formData.items.reduce((sum, it) => sum + (it.quantity * it.purchase_price), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.supplier_id) {
      setError('Please select a supplier');
      return;
    }
    if (formData.items.length === 0) {
      setError('Please add at least one medicine item to the purchase invoice');
      return;
    }

    try {
      await api.post('/purchases', formData);
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save purchase');
    }
  };

  const viewPurchaseDetails = async (id) => {
    try {
      const res = await api.get(`/purchases/${id}`);
      if (res.success) setSelectedPurchase(res.data);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Action Header */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="search-box" style={{ flex: 1, minWidth: '280px' }}>
          <Search size={18} />
          <input
            type="text"
            className="form-input"
            placeholder="Search by purchase invoice # or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={18} />
          <span>New Purchase (GRN)</span>
        </button>
      </div>

      {/* Purchases List */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Supplier</th>
                <th>Total Amount</th>
                <th>Paid Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading purchases...
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No purchase records found.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                      {p.invoice_number}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#f8fafc' }}>{p.supplier_name}</div>
                      {p.supplier_phone && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.supplier_phone}</div>}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      Rs. {Number(p.net_amount).toLocaleString()}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: '#10b981' }}>
                      Rs. {Number(p.paid_amount).toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge ${p.payment_status === 'paid' ? 'badge-success' : p.payment_status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                        {p.payment_status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn-icon" onClick={() => viewPurchaseDetails(p.id)} title="View GRN Details">
                        <Eye size={15} color="#38bdf8" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Purchase GRN Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Record Supplier Purchase (GRN)</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {error && (
                  <div style={{ padding: '0.6rem 1rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                    {error}
                  </div>
                )}

                {/* Top Details */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Supplier *</label>
                    <select
                      className="form-select"
                      value={formData.supplier_id}
                      onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                      required
                    >
                      <option value="">Select Supplier</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name} (Balance: Rs.{s.balance})</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Supplier Invoice / Bill #</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. SUP-INV-8910"
                      value={formData.invoice_number}
                      onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                    />
                  </div>
                </div>

                {/* Add Item Form */}
                <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <h5 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#38bdf8', marginBottom: '0.75rem' }}>
                    + Add Medicines to Invoice
                  </h5>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Medicine</label>
                      <select
                        className="form-select"
                        value={draftItem.medicine_id}
                        onChange={(e) => setDraftItem({ ...draftItem, medicine_id: e.target.value })}
                      >
                        {medicines.map(m => (
                          <option key={m.id} value={m.id}>{m.name} ({m.generic_name})</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Batch #</label>
                      <input
                        type="text"
                        className="form-input"
                        value={draftItem.batch_number}
                        onChange={(e) => setDraftItem({ ...draftItem, batch_number: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Expiry Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={draftItem.expiry_date}
                        onChange={(e) => setDraftItem({ ...draftItem, expiry_date: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Quantity</label>
                      <input
                        type="number"
                        className="form-input"
                        min="1"
                        value={draftItem.quantity}
                        onChange={(e) => setDraftItem({ ...draftItem, quantity: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Purchase Price (Rs.)</label>
                      <input
                        type="number"
                        className="form-input"
                        step="0.1"
                        value={draftItem.purchase_price}
                        onChange={(e) => setDraftItem({ ...draftItem, purchase_price: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Retail Sale Price (Rs.)</label>
                      <input
                        type="number"
                        className="form-input"
                        step="0.1"
                        value={draftItem.sale_price}
                        onChange={(e) => setDraftItem({ ...draftItem, sale_price: e.target.value })}
                      />
                    </div>

                    <button type="button" className="btn btn-secondary" onClick={handleAddDraftItem}>
                      <Plus size={16} />
                      <span>Add Item</span>
                    </button>
                  </div>
                </div>

                {/* Items Added Table */}
                {formData.items.length > 0 && (
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Medicine</th>
                          <th>Batch</th>
                          <th>Expiry</th>
                          <th>Qty</th>
                          <th>Buy Price</th>
                          <th>Line Total</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.items.map((it, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: 600 }}>{it.medicine_name}</td>
                            <td>{it.batch_number}</td>
                            <td>{it.expiry_date}</td>
                            <td>{it.quantity}</td>
                            <td>Rs. {it.purchase_price}</td>
                            <td style={{ fontWeight: 700, color: '#38bdf8' }}>Rs. {(it.quantity * it.purchase_price).toFixed(2)}</td>
                            <td>
                              <button type="button" className="btn-icon" style={{ color: '#ef4444' }} onClick={() => handleRemoveItem(idx)}>
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Payment Breakdown */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Gross Purchase:</p>
                    <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>
                      Rs. {calculateGross().toFixed(2)}
                    </h3>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Amount Paid to Supplier (Rs.)</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="Amount paid"
                      value={formData.paid_amount}
                      onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  <CheckCircle size={16} />
                  Record Purchase & Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Purchase Details Modal */}
      {selectedPurchase && (
        <div className="modal-overlay" onClick={() => setSelectedPurchase(null)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                Purchase Invoice #{selectedPurchase.invoice_number}
              </h3>
              <button className="btn-icon" onClick={() => setSelectedPurchase(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem' }}>
                <div>Supplier: <strong>{selectedPurchase.supplier_name}</strong></div>
                <div>Date: {new Date(selectedPurchase.created_at).toLocaleDateString()}</div>
                <div>Status: <span className="badge badge-success">{selectedPurchase.payment_status}</span></div>
                <div>Total Amount: <strong>Rs. {selectedPurchase.net_amount}</strong></div>
              </div>

              <h5 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem' }}>Received Items:</h5>
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Medicine</th>
                      <th>Batch</th>
                      <th>Qty</th>
                      <th>Buy Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedPurchase.items || []).map((it, i) => (
                      <tr key={i}>
                        <td>{it.medicine_name}</td>
                        <td>{it.batch_number}</td>
                        <td>{it.quantity}</td>
                        <td>Rs. {it.purchase_price}</td>
                        <td style={{ fontWeight: 700 }}>Rs. {it.total_amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedPurchase(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
