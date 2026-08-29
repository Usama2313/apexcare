import React, { useState, useEffect } from 'react';
import { Bell, Clock, Calendar, Sparkles, Activity, Menu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar({ title, subtitle, onQuickPOS, onToggleMobileMenu }) {
  const { user } = useAuth();
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header style={{
      height: '68px',
      background: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border-color)',
      padding: '0 1.25rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0,
      zIndex: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {onToggleMobileMenu && (
          <button 
            className="btn-icon mobile-menu-btn"
            onClick={onToggleMobileMenu}
            title="Toggle Menu"
            style={{ display: 'none' }}
          >
            <Menu size={20} />
          </button>
        )}
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {/* Real-time Clock */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          padding: '0.4rem 0.85rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          fontSize: '0.8rem',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)'
        }}>
          <Clock size={15} color="#38bdf8" />
          <span style={{ color: '#f8fafc', fontWeight: 600 }}>{timeStr}</span>
          <span style={{ color: 'var(--border-light)' }}>|</span>
          <Calendar size={14} color="#10b981" />
          <span>{dateStr}</span>
        </div>

        {/* Quick New Sale Shortcut Button */}
        {onQuickPOS && (
          <button 
            onClick={onQuickPOS}
            className="btn btn-success"
            style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem' }}
          >
            <Sparkles size={16} />
            <span>F1 New Sale</span>
          </button>
        )}

        {/* Server Status Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.35rem 0.75rem',
          background: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          borderRadius: 'var(--radius-full)',
          fontSize: '0.75rem',
          color: '#34d399',
          fontWeight: 600
        }}>
          <span style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            backgroundColor: '#10b981',
            boxShadow: '0 0 8px #10b981'
          }}></span>
          <span>System Online</span>
        </div>
      </div>
    </header>
  );
}
