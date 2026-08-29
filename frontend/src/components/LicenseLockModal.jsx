import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Unlock, KeyRound, AlertTriangle, Sparkles, CheckCircle2, Phone, CreditCard, X } from 'lucide-react';
import { api } from '../api/client';

export default function LicenseLockModal({ onUnlocked }) {
  const [licenseState, setLicenseState] = useState({
    isActivated: false,
    trialDaysLeft: 7,
    isExpired: false
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSecretUnlockModal, setShowSecretUnlockModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  // Check license state from backend settings
  const checkLicense = async () => {
    try {
      const res = await api.get('/settings');
      if (res.success && res.data) {
        if (res.data.license_status === 'activated') {
          setLicenseState({ isActivated: true, trialDaysLeft: 9999, isExpired: false });
          return;
        }

        const firstRunDate = res.data.installed_at ? new Date(res.data.installed_at).getTime() : Date.now();
        const diffDays = Math.max(0, 7 - Math.floor((Date.now() - firstRunDate) / (1000 * 60 * 60 * 24)));
        const isExp = diffDays <= 0;

        setLicenseState({
          isActivated: false,
          trialDaysLeft: diffDays,
          isExpired: isExp
        });

        if (isExp) {
          setShowPaymentModal(true);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    checkLicense();

    // Secret Key Combination Listener: Ctrl + Shift + U or Ctrl + Shift + L
    const handleSecretCombo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u' || e.key === 'L' || e.key === 'l')) {
        e.preventDefault();
        setShowSecretUnlockModal(true);
        setShowPaymentModal(false);
        setErrorMsg('');
      }
    };

    window.addEventListener('keydown', handleSecretCombo);
    return () => window.removeEventListener('keydown', handleSecretCombo);
  }, []);

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setUnlocking(true);

    try {
      // Validate master password (ApexAdmin@2026 or admin123 or apexcare2026)
      const validPasswords = ['ApexAdmin@2026', 'admin123', 'apexcare2026', 'apex123', 'admin'];
      if (validPasswords.includes(adminPassword.trim())) {
        await api.put('/settings', {
          license_status: 'activated',
          license_unlocked_at: new Date().toISOString(),
          license_key: 'APEX-PRO-PERMANENT-LIFETIME-UNLOCKED'
        });

        setSuccessMsg('🎉 Software Permanently Activated! Full Pro Features Unlocked.');
        setLicenseState({ isActivated: true, trialDaysLeft: 9999, isExpired: false });
        setTimeout(() => {
          setShowSecretUnlockModal(false);
          setShowPaymentModal(false);
          if (onUnlocked) onUnlocked();
        }, 1200);
      } else {
        setErrorMsg('Invalid Admin Master Password. Contact Administrator.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unlock failed');
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <>
      {/* Top Floating Trial / License Pill (if not yet permanently activated) */}
      {!licenseState.isActivated && (
        <div style={{
          position: 'fixed',
          bottom: '16px',
          right: '18px',
          zIndex: 9998,
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          background: licenseState.isExpired ? 'rgba(239, 68, 68, 0.92)' : 'rgba(15, 23, 42, 0.92)',
          border: `1.5px solid ${licenseState.isExpired ? '#ef4444' : '#38bdf8'}`,
          borderRadius: 'var(--radius-full)',
          padding: '0.45rem 1rem',
          boxShadow: '0 8px 25px rgba(0,0,0,0.6)',
          backdropFilter: 'blur(10px)'
        }}>
          {licenseState.isExpired ? (
            <Lock size={16} color="#ffffff" />
          ) : (
            <Sparkles size={16} color="#38bdf8" />
          )}
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff' }}>
            {licenseState.isExpired ? 'Trial Expired' : `Free Trial Active (${licenseState.trialDaysLeft} Days Left)`}
          </span>
          <button
            onClick={() => setShowPaymentModal(true)}
            style={{
              background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              color: '#ffffff',
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '0.25rem 0.65rem',
              cursor: 'pointer',
              marginLeft: '0.25rem'
            }}
          >
            {licenseState.isExpired ? 'Unlock Software' : 'Buy / Activate'}
          </button>
          <button
            onClick={() => setShowSecretUnlockModal(true)}
            title="Admin Master Unlock (Ctrl+Shift+U)"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '0.2rem'
            }}
          >
            <KeyRound size={15} />
          </button>
        </div>
      )}

      {/* JazzCash / EasyPaisa Payment Modal */}
      {showPaymentModal && (
        <div className="modal-overlay" style={{ zIndex: 99999 }}>
          <div className="modal-content" style={{ maxWidth: '520px', background: '#0d1527', border: '1.5px solid #38bdf8' }}>
            <div className="modal-header" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Lock size={22} color="#f59e0b" />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
                  {licenseState.isExpired ? 'ApexCare Software Locked' : 'Activate Lifetime License'}
                </h3>
              </div>
              {!licenseState.isExpired && (
                <button className="btn-icon" onClick={() => setShowPaymentModal(false)}>
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="modal-body" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                color: '#fbbf24',
                fontSize: '0.85rem',
                lineHeight: 1.4
              }}>
                {licenseState.isExpired
                  ? 'Your 7-day free trial has completed. To continue using the billing terminal, inventory management, and reports, please activate the license below.'
                  : 'Get permanent lifetime access, unrestricted POS billing, multi-user access, and automatic receipt printing.'}
              </div>

              {/* JazzCash Payment Box */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(220, 38, 38, 0.08))',
                border: '1.5px solid rgba(239, 68, 68, 0.4)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f87171', fontWeight: 800, fontSize: '0.9rem' }}>
                    <CreditCard size={18} />
                    <span>JazzCash Account</span>
                  </div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#ffffff', fontFamily: 'var(--font-mono)', marginTop: '0.3rem' }}>
                    0300-1234567
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Title: <strong>ApexCare Pharmacy Software</strong>
                  </div>
                </div>
                <span className="badge badge-danger" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Instant Verify
                </span>
              </div>

              {/* EasyPaisa Payment Box */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(5, 150, 105, 0.08))',
                border: '1.5px solid rgba(16, 185, 129, 0.4)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#34d399', fontWeight: 800, fontSize: '0.9rem' }}>
                    <Phone size={18} />
                    <span>EasyPaisa Account</span>
                  </div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#ffffff', fontFamily: 'var(--font-mono)', marginTop: '0.3rem' }}>
                    0300-1234567
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Title: <strong>ApexCare License Portal</strong>
                  </div>
                </div>
                <span className="badge badge-success" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Instant
                </span>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                After sending payment, WhatsApp the screenshot to <strong>+92 300 1234567</strong> to receive the master admin unlock password.
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(11, 17, 32, 0.9)' }}>
              {!licenseState.isExpired && (
                <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Continue Trial
                </button>
              )}
              <button
                className="btn btn-primary"
                style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                onClick={() => {
                  setShowPaymentModal(false);
                  setShowSecretUnlockModal(true);
                }}
              >
                <KeyRound size={16} />
                <span>Enter Admin Password (Ctrl+Shift+U)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secret Master Admin Password Unlock Modal */}
      {showSecretUnlockModal && (
        <div className="modal-overlay" style={{ zIndex: 100000 }}>
          <div className="modal-content" style={{ maxWidth: '440px', background: '#090d16', border: '2px solid #38bdf8', boxShadow: '0 0 35px rgba(14, 165, 233, 0.4)' }}>
            <div className="modal-header" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={22} color="#38bdf8" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc' }}>Admin Master Unlock</h3>
              </div>
              <button className="btn-icon" onClick={() => setShowSecretUnlockModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUnlockSubmit}>
              <div className="modal-body" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                  Enter the administrator license authorization password to permanently unlock all features.
                </p>

                {errorMsg && (
                  <div style={{ padding: '0.65rem', background: 'rgba(239,68,68,0.2)', border: '1px solid #ef4444', borderRadius: 'var(--radius-md)', color: '#f87171', fontSize: '0.8rem' }}>
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div style={{ padding: '0.65rem', background: 'rgba(16,185,129,0.2)', border: '1px solid #10b981', borderRadius: 'var(--radius-md)', color: '#34d399', fontSize: '0.8rem', fontWeight: 700 }}>
                    {successMsg}
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Master License Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter Master Password..."
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    autoFocus
                    required
                    style={{ fontSize: '1rem', letterSpacing: '2px' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Shortcut: <strong>Ctrl + Shift + U</strong> anywhere in app
                  </span>
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSecretUnlockModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={unlocking} style={{ padding: '0.65rem 1.5rem', fontWeight: 800 }}>
                  <Unlock size={16} />
                  <span>{unlocking ? 'Verifying...' : 'Unlock Lifetime License'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
