import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Pill, 
  Boxes, 
  Truck, 
  Users, 
  UserCheck, 
  BarChart3, 
  ShieldCheck, 
  Settings, 
  LogOut,
  Cross
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/client';

export default function Sidebar({ currentPage, setCurrentPage }) {
  const { user, logout } = useAuth();
  const [storeName, setStoreName] = useState('APEXCARE');
  const [logoUrl, setLogoUrl] = useState('/uploads/logo.jpg');

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.success && res.data) {
        if (res.data.store_name) setStoreName(res.data.store_name);
        if (res.data.store_logo_url) setLogoUrl(res.data.store_logo_url);
      }
    }).catch(console.error);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'pharmacist', 'cashier'] },
    { id: 'pos', label: 'POS Billing', icon: ShoppingCart, roles: ['admin', 'pharmacist', 'cashier'] },
    { id: 'medicines', label: 'Medicines', icon: Pill, roles: ['admin', 'pharmacist', 'cashier'] },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes, roles: ['admin', 'pharmacist'] },
    { id: 'purchases', label: 'Purchases (GRN)', icon: Truck, roles: ['admin', 'pharmacist'] },
    { id: 'suppliers', label: 'Suppliers', icon: UserCheck, roles: ['admin', 'pharmacist'] },
    { id: 'customers', label: 'Customers', icon: Users, roles: ['admin', 'pharmacist', 'cashier'] },
    { id: 'reports', label: 'Reports & P&L', icon: BarChart3, roles: ['admin', 'pharmacist'] },
    { id: 'users', label: 'Staff & Roles', icon: ShieldCheck, roles: ['admin'] },
    { id: 'settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  ];

  const allowedNav = navItems.filter(item => !user || item.roles.includes(user.role));

  return (
    <aside style={{
      width: '260px',
      background: 'linear-gradient(180deg, #0d1527 0%, #080d1a 100%)',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      flexShrink: 0,
      userSelect: 'none'
    }}>
      {/* Brand Header */}
      <div style={{
        padding: '1.25rem 1.25rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.85rem',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(16, 185, 129, 0.2))',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 15px rgba(14, 165, 233, 0.3)',
          overflow: 'hidden',
          flexShrink: 0
        }}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          ) : (
            <Pill size={22} color="#38bdf8" />
          )}
        </div>
        <div style={{ overflow: 'hidden' }}>
          <h1 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', textTransform: 'uppercase' }}>
            {storeName}
          </h1>
          <p style={{ fontSize: '0.68rem', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.06em' }}>
            PHARMACY ERP
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav style={{ flex: 1, padding: '1rem 0.75rem', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {allowedNav.map(item => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.65rem 0.95rem',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: isActive 
                    ? 'linear-gradient(90deg, rgba(14, 165, 233, 0.2), rgba(14, 165, 233, 0.05))' 
                    : 'transparent',
                  color: isActive ? '#38bdf8' : 'var(--text-secondary)',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                  borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                    e.currentTarget.style.color = '#f8fafc';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }
                }}
              >
                <Icon size={18} color={isActive ? '#38bdf8' : 'currentColor'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* User Info & Logout footer */}
      <div style={{
        padding: '1rem 1.25rem',
        borderTop: '1px solid var(--border-color)',
        background: 'rgba(11, 17, 32, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.85rem',
            color: '#fff',
            flexShrink: 0
          }}>
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{ fontSize: '0.825rem', fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {user?.name || 'Staff User'}
            </p>
            <span className="badge" style={{
              fontSize: '0.65rem',
              padding: '0.15rem 0.45rem',
              background: user?.role === 'admin' ? 'rgba(239, 68, 68, 0.2)' : user?.role === 'pharmacist' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.2)',
              color: user?.role === 'admin' ? '#f87171' : user?.role === 'pharmacist' ? '#34d399' : '#38bdf8',
              border: 'none',
              textTransform: 'uppercase'
            }}>
              {user?.role || 'Staff'}
            </span>
          </div>
        </div>

        <button 
          onClick={logout}
          title="Sign Out"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '0.4rem',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color var(--transition-fast)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
