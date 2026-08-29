import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Barcode, 
  Trash2, 
  Plus, 
  Minus, 
  CreditCard, 
  DollarSign, 
  User, 
  CheckCircle, 
  Receipt, 
  Clock, 
  RotateCcw,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { api } from '../api/client';
import ReceiptModal from '../components/ReceiptModal';

export default function POS() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState({ id: null, name: 'Walk-in Customer' });
  const [cart, setCart] = useState([]);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completedSale, setCompletedSale] = useState(null);

  const searchInputRef = useRef(null);

  useEffect(() => {
    // Fetch customers
    api.get('/customers?active=true')
      .then(res => {
        if (res.success) setCustomers(res.data);
      })
      .catch(console.error);

    // Auto-focus search input
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // Search medicines
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/medicines/search?q=${encodeURIComponent(searchTerm.trim())}`);
        if (res.success) {
          setSearchResults(res.data);
        }
      } catch (err) {
        console.error(err);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Handle Global Shortcuts (F2 Checkout)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        handleCheckout();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, selectedCustomer, discountAmount, taxPercent, paidAmount, paymentMethod, paymentStatus, notes, loading]);

  // Handle Barcode Scan / Enter
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults.length > 0) {
        addToCart(searchResults[0]);
      }
    }
  };

  const addToCart = (med) => {
    if (!med.batch_id || med.total_stock <= 0) {
      setError(`"${med.name}" has no stock available!`);
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.medicine_id === med.id && item.batch_id === med.batch_id);
      if (existing) {
        if (existing.quantity >= med.total_stock) {
          setError(`Cannot add more than available stock (${med.total_stock})`);
          return prev;
        }
        return prev.map(item => 
          item.medicine_id === med.id && item.batch_id === med.batch_id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [
          ...prev,
          {
            medicine_id: med.id,
            medicine_name: med.name,
            generic_name: med.generic_name,
            batch_id: med.batch_id,
            batch_number: med.batch_number,
            expiry_date: med.expiry_date,
            unit: med.unit,
            sale_price: med.sale_price,
            max_stock: med.total_stock,
            quantity: 1,
            discount_percent: 0,
          }
        ];
      }
    });

    setSearchTerm('');
    setSearchResults([]);
    setError('');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  const updateQuantity = (index, qty) => {
    const newQty = parseInt(qty);
    if (isNaN(newQty) || newQty <= 0) return;
    
    setCart(prev => {
      const item = prev[index];
      if (newQty > item.max_stock) {
        setError(`Max stock limit is ${item.max_stock}`);
        return prev;
      }
      const updated = [...prev];
      updated[index] = { ...item, quantity: newQty };
      return updated;
    });
  };

  const updateItemDiscount = (index, disc) => {
    const d = parseFloat(disc) || 0;
    setCart(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], discount_percent: Math.min(100, Math.max(0, d)) };
      return updated;
    });
  };

  const removeFromCart = (index) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountAmount(0);
    setTaxPercent(0);
    setPaidAmount('');
    setError('');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => {
    const lineTotal = (item.quantity * item.sale_price) * (1 - (item.discount_percent || 0) / 100);
    return sum + lineTotal;
  }, 0);

  const taxAmount = (subtotal * (parseFloat(taxPercent) || 0)) / 100;
  const netPayable = Math.max(0, subtotal - (parseFloat(discountAmount) || 0) + taxAmount);
  
  const tendered = parseFloat(paidAmount) || 0;
  const changeDue = Math.max(0, tendered - netPayable);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setError('Cart is empty. Please add items to checkout.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        customer_id: selectedCustomer.id,
        customer_name: selectedCustomer.name,
        items: cart.map(item => ({
          medicine_id: item.medicine_id,
          batch_id: item.batch_id,
          quantity: item.quantity,
          sale_price: item.sale_price,
          discount_percent: item.discount_percent
        })),
        discount_amount: parseFloat(discountAmount) || 0,
        tax_amount: taxAmount,
        paid_amount: paidAmount === '' ? netPayable : parseFloat(paidAmount),
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        notes: notes
      };

      const res = await api.post('/sales', payload);
      if (res.success) {
        setCompletedSale(res.data);
        clearCart();
      }
    } catch (err) {
      setError(err.message || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      gap: '1.25rem', 
      minHeight: 'calc(100vh - 100px)', 
      maxHeight: '100%',
      overflowY: 'auto',
      paddingBottom: '1rem',
      flexWrap: 'wrap'
    }}>
      {/* Left Column: Product Search & Cart Table */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
        {/* Search & Scanner Input */}
        <div className="glass-card" style={{ padding: '0.85rem 1.25rem', position: 'relative', zIndex: 100 }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <div className="search-box" style={{ flex: 1, position: 'relative' }}>
              <Barcode size={18} color="#38bdf8" />
              <input
                ref={searchInputRef}
                type="text"
                className="form-input"
                style={{ fontSize: '1rem', padding: '0.65rem 0.85rem 0.65rem 2.75rem', fontFamily: 'var(--font-mono)' }}
                placeholder="Scan Barcode or Search Medicine Name / Generic (e.g. Panadol, Augmentin)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
            </div>
            <button className="btn btn-secondary" onClick={clearCart} title="Reset Cart">
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
            {completedSale && (
              <button 
                className="btn btn-secondary" 
                onClick={() => setCompletedSale(completedSale)} 
                title="Reprint last completed invoice"
                style={{ borderColor: 'rgba(56, 189, 248, 0.4)', color: '#38bdf8' }}
              >
                <Receipt size={16} />
                <span>Last Bill</span>
              </button>
            )}
          </div>

          {/* Quick Sample Medicine Suggestions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
              <Sparkles size={13} color="#38bdf8" />
              <span>Quick Medicines:</span>
            </span>
            {['Panadol 500mg', 'Brufen 400mg', 'Augmentin 1g', 'Risek 20mg', 'Nexium 40mg', 'Novidat 500mg'].map((sampleMed) => (
              <button
                key={sampleMed}
                type="button"
                onClick={() => setSearchTerm(sampleMed)}
                style={{
                  background: 'rgba(14, 165, 233, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: 'var(--radius-full)',
                  color: '#38bdf8',
                  fontSize: '0.74rem',
                  padding: '0.2rem 0.65rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  transition: 'all var(--transition-fast)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(14, 165, 233, 0.28)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(14, 165, 233, 0.12)'; }}
              >
                + {sampleMed}
              </button>
            ))}
          </div>

          {/* Autocomplete Dropdown - Elevated Above Table */}
          {searchResults.length > 0 && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: '1.25rem',
              right: '1.25rem',
              zIndex: 99999,
              background: '#090d16',
              border: '1.5px solid #38bdf8',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.95), 0 0 25px rgba(14, 165, 233, 0.35)',
              maxHeight: '340px',
              overflowY: 'auto'
            }}>
              <div style={{ padding: '0.4rem 0.85rem', background: 'rgba(14, 165, 233, 0.15)', borderBottom: '1px solid rgba(56, 189, 248, 0.2)', fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', display: 'flex', justifyContent: 'space-between' }}>
                <span>Found {searchResults.length} Match(es) - Click to Add</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Press Enter for 1st item</span>
              </div>
              {searchResults.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    background: '#0d1527',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#182747'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#0d1527'; }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, color: '#f8fafc', fontSize: '0.95rem' }}>{item.name}</span>
                      <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>{item.unit}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>Batch: {item.batch_number}</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {item.generic_name} • Exp: <strong style={{ color: '#fbbf24' }}>{item.expiry_date}</strong>
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: '#38bdf8', fontSize: '1rem', fontFamily: 'var(--font-mono)' }}>
                      Rs. {Number(item.sale_price).toFixed(2)}
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                      {item.total_stock} in stock
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div style={{
            padding: '0.65rem 1rem',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#f87171',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Cart Item Table */}
        <div className="glass-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>
              Current Invoice Items ({cart.length})
            </h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              FEFO batch auto-applied
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {cart.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Barcode size={48} style={{ opacity: 0.3, margin: '0 auto 1rem auto' }} />
                <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>Terminal Ready</p>
                <p style={{ fontSize: '0.8rem' }}>Scan a barcode or search a medicine above to begin billing</p>
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine Details</th>
                    <th>Price</th>
                    <th style={{ width: '130px', textAlign: 'center' }}>Qty</th>
                    <th style={{ width: '90px' }}>Disc %</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ width: '50px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item, idx) => {
                    const lineTotal = (item.quantity * item.sale_price) * (1 - (item.discount_percent || 0) / 100);
                    return (
                      <tr key={idx}>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{idx + 1}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#f8fafc' }}>{item.medicine_name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                            Batch: {item.batch_number} • Exp: {item.expiry_date} • {item.unit}
                          </div>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>
                          Rs. {Number(item.sale_price).toFixed(2)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                            <button 
                              className="btn-icon" 
                              style={{ padding: '0.2rem' }}
                              onClick={() => updateQuantity(idx, item.quantity - 1)}
                            >
                              <Minus size={14} />
                            </button>
                            <input
                              type="number"
                              className="form-input"
                              style={{ width: '55px', textAlign: 'center', padding: '0.25rem', fontFamily: 'var(--font-mono)' }}
                              value={item.quantity}
                              min="1"
                              max={item.max_stock}
                              onChange={(e) => updateQuantity(idx, e.target.value)}
                            />
                            <button 
                              className="btn-icon" 
                              style={{ padding: '0.2rem' }}
                              onClick={() => updateQuantity(idx, item.quantity + 1)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <input
                            type="number"
                            className="form-input"
                            style={{ width: '65px', textAlign: 'center', padding: '0.25rem' }}
                            value={item.discount_percent}
                            min="0"
                            max="100"
                            onChange={(e) => updateItemDiscount(idx, e.target.value)}
                          />
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                          Rs. {lineTotal.toFixed(2)}
                        </td>
                        <td>
                          <button 
                            className="btn-icon" 
                            style={{ color: '#ef4444', borderColor: 'transparent' }}
                            onClick={() => removeFromCart(idx)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Customer & Checkout Summary */}
      <div style={{ 
        width: '380px', 
        maxWidth: '100%',
        display: 'flex', 
        flexDirection: 'column', 
        gap: '1rem', 
        flexShrink: 0,
        overflowY: 'auto'
      }}>
        {/* Customer Box */}
        <div className="glass-card" style={{ padding: '0.9rem 1.25rem' }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
            <User size={14} />
            <span>Select Customer</span>
          </label>
          <select 
            className="form-select"
            value={selectedCustomer.id || ''}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                setSelectedCustomer({ id: null, name: 'Walk-in Customer' });
              } else {
                const c = customers.find(item => item.id === parseInt(val));
                if (c) setSelectedCustomer(c);
              }
            }}
          >
            <option value="">Walk-in Customer</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(${c.phone})` : ''} {c.balance > 0 ? `[Bal: Rs.${c.balance}]` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Bill Summary & Payment Calculations */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', padding: '1.25rem', overflowY: 'auto' }}>
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc', marginBottom: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Checkout Summary</span>
              <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{cart.length} Item(s)</span>
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Gross Total:</span>
                <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>Rs. {subtotal.toFixed(2)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Discount (Rs.):</span>
                <input
                  type="number"
                  className="form-input"
                  style={{ width: '90px', padding: '0.25rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)' }}
                  value={discountAmount}
                  min="0"
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tax Rate (%):</span>
                <input
                  type="number"
                  className="form-input"
                  style={{ width: '90px', padding: '0.25rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)' }}
                  value={taxPercent}
                  min="0"
                  onChange={(e) => setTaxPercent(e.target.value)}
                />
              </div>

              {/* Net Payable Highlight */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(16, 185, 129, 0.15))',
                border: '1.5px solid rgba(56, 189, 248, 0.4)',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                margin: '0.25rem 0'
              }}>
                <span style={{ fontWeight: 800, color: '#f8fafc', fontSize: '0.95rem' }}>NET PAYABLE:</span>
                <span style={{ fontWeight: 800, color: '#38bdf8', fontSize: '1.35rem', fontFamily: 'var(--font-mono)' }}>
                  Rs. {netPayable.toFixed(2)}
                </span>
              </div>

              {/* Payment Mode Selector */}
              <div className="form-group" style={{ marginBottom: '0.25rem' }}>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Payment Mode</label>
                <select 
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">💵 Cash Counter</option>
                  <option value="card">💳 Debit/Credit Card</option>
                  <option value="easypaisa">📱 EasyPaisa / JazzCash</option>
                  <option value="bank">🏦 Bank Transfer</option>
                  <option value="credit">📑 Customer Khata / Credit</option>
                </select>
              </div>

              {/* Cash Received Input & Change */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Cash Tendered:</span>
                <input
                  type="number"
                  className="form-input"
                  style={{ width: '120px', padding: '0.35rem 0.5rem', textAlign: 'right', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                  placeholder={netPayable.toFixed(0)}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                />
              </div>

              {changeDue > 0 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  background: 'rgba(16, 185, 129, 0.15)',
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  color: '#34d399',
                  fontWeight: 700
                }}>
                  <span>Return Change:</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>Rs. {changeDue.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Checkout & Print Button - Always clearly visible and styled */}
          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', marginTop: '0.25rem' }}>
            <button
              className="btn btn-success"
              style={{ 
                width: '100%', 
                padding: '0.85rem 1rem', 
                fontSize: '1.05rem', 
                fontWeight: 800,
                boxShadow: '0 4px 15px rgba(16, 185, 129, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              onClick={handleCheckout}
              disabled={loading || cart.length === 0}
            >
              <CheckCircle size={20} />
              <span>{loading ? 'Processing Sale...' : 'Complete & Print (F2)'}</span>
            </button>
            <div style={{ textAlign: 'center', marginTop: '0.4rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Press <strong>F2</strong> to instant checkout & print receipt
            </div>
          </div>
        </div>
      </div>

      {/* Completed Sale Receipt Modal */}
      {completedSale && (
        <ReceiptModal sale={completedSale} onClose={() => setCompletedSale(null)} />
      )}
    </div>
  );
}
