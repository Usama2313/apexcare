import React, { useState, useEffect } from 'react';
import { Printer, X, CheckCircle, Store, Phone, FileText } from 'lucide-react';
import { api } from '../api/client';

export default function ReceiptModal({ sale, onClose }) {
  const [settings, setSettings] = useState({
    store_name: 'ApexCare Prime Pharmacy',
    store_address: 'Main Bazaar, Lahore, Pakistan',
    store_phone: '+92 300 1234567 / 042-35889900',
    store_logo_url: '/uploads/logo.jpg',
    receipt_footer: 'Thank you for shopping with us! Medicines sold cannot be returned without original receipt.'
  });

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.success && res.data) {
        setSettings(prev => ({ ...prev, ...res.data }));
      }
    }).catch(console.error);
  }, []);

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const logoSrc = settings.store_logo_url || '/uploads/logo.jpg';

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 99999 }}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '460px', overflow: 'hidden' }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={20} color="#10b981" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>Sale Receipt & Print</h3>
          </div>
          <button className="btn-icon" onClick={onClose} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ background: '#0b1120', padding: '1rem', maxHeight: '72vh', overflowY: 'auto' }}>
          {/* Paper Bill Container */}
          <div 
            className="receipt-printable" 
            style={{ 
              background: '#ffffff', 
              color: '#000000', 
              borderRadius: '6px', 
              padding: '16px 14px', 
              fontFamily: "'Courier New', Courier, monospace", 
              fontSize: '11.5px', 
              lineHeight: 1.35,
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              margin: '0 auto',
              maxWidth: '380px'
            }}
          >
            {/* Store Header with Logo */}
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              {logoSrc && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '6px' }}>
                  <img 
                    src={logoSrc} 
                    alt="Store Logo" 
                    style={{ maxHeight: '65px', maxWidth: '120px', objectFit: 'contain', borderRadius: '4px' }} 
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              )}
              <h2 style={{ fontSize: '15px', fontWeight: '900', margin: '0 0 2px 0', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#000000' }}>
                {settings.store_name || 'APEXCARE PRIME PHARMACY'}
              </h2>
              <p style={{ margin: '1px 0', fontSize: '10.5px', color: '#222' }}>
                {settings.store_address || 'Main Bazaar, Lahore, Pakistan'}
              </p>
              <p style={{ margin: '1px 0', fontSize: '10.5px', fontWeight: 'bold', color: '#111' }}>
                Tel: {settings.store_phone || '0300-1234567'} | NTN: 8934120-7
              </p>
              <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }}></div>
            </div>

            {/* Invoice Meta */}
            <div style={{ fontSize: '11px', marginBottom: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Invoice: <strong>#{sale.invoice_number}</strong></span>
                <span>{new Date(sale.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Date: {new Date(sale.created_at || Date.now()).toLocaleDateString()}</span>
                <span>Cashier: {sale.cashier_name || 'Admin'}</span>
              </div>
              <div style={{ marginTop: '2px' }}>
                Customer: <strong>{sale.customer_name || 'Walk-in Customer'}</strong>
              </div>
              <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }}></div>
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '6px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #000' }}>
                  <th style={{ textAlign: 'left', padding: '2px 0' }}>Item</th>
                  <th style={{ textAlign: 'center', padding: '2px 0', width: '35px' }}>Qty</th>
                  <th style={{ textAlign: 'right', padding: '2px 0', width: '55px' }}>Rate</th>
                  <th style={{ textAlign: 'right', padding: '2px 0', width: '60px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(sale.items || []).map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px dotted #ddd' }}>
                    <td style={{ padding: '3px 0', wordBreak: 'break-word' }}>
                      <div style={{ fontWeight: 'bold' }}>{it.medicine_name || it.name}</div>
                      {it.batch_number && (
                        <div style={{ fontSize: '9.5px', color: '#555' }}>
                          B:{it.batch_number} {it.discount_percent > 0 ? `(Disc ${it.discount_percent}%)` : ''}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', padding: '3px 0', verticalAlign: 'top' }}>{it.quantity}</td>
                    <td style={{ textAlign: 'right', padding: '3px 0', verticalAlign: 'top' }}>{Number(it.sale_price).toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '3px 0', fontWeight: 'bold', verticalAlign: 'top' }}>
                      {Number(it.total_amount || (it.quantity * it.sale_price * (1 - (it.discount_percent || 0)/100))).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }}></div>

            {/* Financial Breakdown */}
            <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Gross Subtotal:</span>
                <span>Rs. {Number(sale.total_amount || 0).toFixed(2)}</span>
              </div>
              {Number(sale.discount_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c2410c' }}>
                  <span>Discount:</span>
                  <span>- Rs. {Number(sale.discount_amount).toFixed(2)}</span>
                </div>
              )}
              {Number(sale.tax_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tax:</span>
                  <span>+ Rs. {Number(sale.tax_amount).toFixed(2)}</span>
                </div>
              )}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                fontSize: '13px', 
                fontWeight: '900', 
                borderTop: '1.5px solid #000', 
                borderBottom: '1.5px solid #000', 
                padding: '4px 0', 
                margin: '4px 0' 
              }}>
                <span>NET PAYABLE:</span>
                <span>Rs. {Number(sale.net_amount || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Payment Mode ({sale.payment_method || 'Cash'}):</span>
                <span>Rs. {Number(sale.paid_amount || sale.net_amount || 0).toFixed(2)}</span>
              </div>
              {Number(sale.change_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>Change Due:</span>
                  <span>Rs. {Number(sale.change_amount).toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Footer Notes */}
            <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '10px', color: '#333' }}>
              <p style={{ margin: '2px 0', fontWeight: 'bold' }}>*** {settings.receipt_footer || 'Thank you for your visit!'} ***</p>
              <p style={{ margin: '2px 0' }}>Medicines once sold cannot be returned without receipt</p>
              <p style={{ margin: '2px 0', fontSize: '9.5px', color: '#666' }}>Powered by ApexCare Pharmacy Software</p>
            </div>
          </div>
        </div>

        {/* Modal Action Bar */}
        <div className="modal-footer" style={{ padding: '0.85rem 1.25rem', display: 'flex', justifyContent: 'space-between', background: 'var(--bg-card)' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Close Window
          </button>
          <button 
            className="btn btn-success" 
            onClick={handlePrint}
            style={{ padding: '0.65rem 1.5rem', fontWeight: 800, fontSize: '0.95rem', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)' }}
          >
            <Printer size={18} />
            <span>Print Receipt Now (Ctrl+P)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

