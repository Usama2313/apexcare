import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import LicenseLockModal from './components/LicenseLockModal';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Medicines from './pages/Medicines';
import Inventory from './pages/Inventory';
import Purchases from './pages/Purchases';
import Suppliers from './pages/Suppliers';
import Customers from './pages/Customers';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Settings from './pages/Settings';

function MainApp() {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keyboard shortcut: F1 for Quick POS
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setCurrentPage('pos');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#090d16',
        color: '#38bdf8',
        fontWeight: 700
      }}>
        Initializing ApexCare Pharmacy System...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const getPageDetails = () => {
    switch (currentPage) {
      case 'dashboard':
        return { title: 'Pharmacy Dashboard', subtitle: 'Live overview, metrics and performance indicators' };
      case 'pos':
        return { title: 'Point of Sale (POS)', subtitle: 'Fast retail checkout & thermal billing terminal' };
      case 'medicines':
        return { title: 'Medicines Master Catalog', subtitle: 'Manage brands, generics, categories and units' };
      case 'inventory':
        return { title: 'Inventory & Batch Stock', subtitle: 'Track batches, expiry dates, and stock adjustments' };
      case 'purchases':
        return { title: 'Goods Received (GRN)', subtitle: 'Supplier purchase orders and inventory updates' };
      case 'suppliers':
        return { title: 'Suppliers Directory', subtitle: 'Supplier contact details and ledger balances' };
      case 'customers':
        return { title: 'Customers & Credit Khata', subtitle: 'Customer balances, loyalty, and contact records' };
      case 'reports':
        return { title: 'Reports & Profit / Loss', subtitle: 'Financial analytics, gross margins, and top medicines' };
      case 'users':
        return { title: 'Staff & Role Management', subtitle: 'Configure user logins and access permissions' };
      case 'settings':
        return { title: 'Store Configuration', subtitle: 'Pharmacy branding, receipts, thresholds, and parameters' };
      default:
        return { title: 'Pharmacy Software', subtitle: '' };
    }
  };

  const { title, subtitle } = getPageDetails();

  return (
    <div className="app-container">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            zIndex: 998
          }}
        />
      )}

      {/* Sidebar Navigation */}
      <div className={`sidebar-wrapper ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <Sidebar 
          currentPage={currentPage} 
          setCurrentPage={(page) => {
            setCurrentPage(page);
            setMobileMenuOpen(false);
          }} 
        />
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        <Navbar 
          title={title} 
          subtitle={subtitle} 
          onQuickPOS={() => setCurrentPage('pos')}
          onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
        />

        <main className="page-body">
          {currentPage === 'dashboard' && <Dashboard setCurrentPage={setCurrentPage} />}
          {currentPage === 'pos' && <POS />}
          {currentPage === 'medicines' && <Medicines />}
          {currentPage === 'inventory' && <Inventory />}
          {currentPage === 'purchases' && <Purchases />}
          {currentPage === 'suppliers' && <Suppliers />}
          {currentPage === 'customers' && <Customers />}
          {currentPage === 'reports' && <Reports />}
          {currentPage === 'users' && <Users />}
          {currentPage === 'settings' && <Settings />}
        </main>
      </div>

      {/* License & Free Trial Management with Secret Shortcut */}
      <LicenseLockModal onUnlocked={() => window.location.reload()} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
