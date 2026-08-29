import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, CheckCircle, Store, Receipt, AlertCircle } from 'lucide-react';
import { api } from '../api/client';

export default function Settings() {
  const [settings, setSettings] = useState({
    store_name: 'Abuzar Medical Store',
    store_address: 'Main Bazaar, Lahore, Pakistan',
    store_phone: '0300-1234567',
    store_email: 'info@abuzarpharmacy.com',
    store_logo_url: '',
    currency: 'Rs.',
    tax_rate: '0',
    low_stock_threshold: '10',
    expiry_alert_days: '90',
    receipt_footer: 'Thank you for shopping with us! Medicines sold cannot be returned without receipt.',
    invoice_prefix_sale: 'INV',
    invoice_prefix_purchase: 'PUR'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/settings');
        if (res.success && res.data) {
          setSettings(prev => ({ ...prev, ...res.data }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    try {
      const res = await api.put('/settings', settings);
      if (res.success) {
        setSuccessMsg('Settings updated and applied successfully!');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Pharmacy Configuration & Settings</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Configure business branding, receipt prints, alerts and tax rates</p>
        </div>
      </div>

      {successMsg && (
        <div style={{
          padding: '0.75rem 1rem',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          borderRadius: 'var(--radius-md)',
          color: '#34d399',
          fontSize: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Pharmacy Store Identity */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <Store size={18} color="#38bdf8" />
            <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Store Details</h4>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Store / Pharmacy Name</label>
              <input
                type="text"
                className="form-input"
                value={settings.store_name}
                onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Helpline / Phone</label>
              <input
                type="text"
                className="form-input"
                value={settings.store_phone}
                onChange={(e) => setSettings({ ...settings, store_phone: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-input"
                value={settings.store_address}
                onChange={(e) => setSettings({ ...settings, store_address: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={settings.store_email}
                onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
              />
            </div>
          </div>

            <div className="form-group">
              <label className="form-label">Store Logo & Branding (Used on Receipts & Sidebar)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{
                  width: '70px',
                  height: '70px',
                  borderRadius: '12px',
                  background: '#090d16',
                  border: '1.5px solid rgba(56, 189, 248, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                  boxShadow: '0 0 15px rgba(14, 165, 233, 0.25)'
                }}>
                  {settings.store_logo_url ? (
                    <img 
                      src={settings.store_logo_url} 
                      alt="Logo Preview" 
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                      onError={(e) => { e.currentTarget.src = '/uploads/logo.jpg'; }}
                    />
                  ) : (
                    <Store size={28} color="#38bdf8" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem' }}>
                    Upload New Logo (JPG, PNG, WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-input"
                    style={{ padding: '0.4rem 0.6rem', fontSize: '0.82rem' }}
                    onChange={async (e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      const form = new FormData();
                      form.append('logo', file);
                      try {
                        const res = await api.post('/settings/logo', form);
                        if (res.success && res.data) {
                          setSettings(prev => ({ ...prev, store_logo_url: res.data.store_logo_url }));
                          setSuccessMsg('Logo uploaded and applied to receipts & sidebar!');
                          setTimeout(() => setSuccessMsg(''), 3500);
                        }
                      } catch (err) {
                        alert('Logo upload failed: ' + (err.message || 'Error'));
                      }
                    }}
                  />
                </div>
              </div>
            </div>
        </div>

        {/* System Thresholds & Receipt */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <Receipt size={18} color="#10b981" />
            <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Thresholds & Receipt Footer</h4>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Currency Symbol</label>
              <input
                type="text"
                className="form-input"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Low Stock Threshold</label>
              <input
                type="number"
                className="form-input"
                value={settings.low_stock_threshold}
                onChange={(e) => setSettings({ ...settings, low_stock_threshold: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Expiry Alert (Days)</label>
              <input
                type="number"
                className="form-input"
                value={settings.expiry_alert_days}
                onChange={(e) => setSettings({ ...settings, expiry_alert_days: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Receipt Footer Note</label>
            <textarea
              className="form-textarea"
              value={settings.receipt_footer}
              onChange={(e) => setSettings({ ...settings, receipt_footer: e.target.value })}
            />
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.75rem', fontSize: '1rem' }} disabled={saving}>
            <Save size={18} />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
