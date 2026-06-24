import React, { useState, useEffect } from 'react';
import { 
  Menu, 
  X, 
  Warehouse, 
  User, 
  LogOut, 
  Package, 
  Boxes, 
  FileOutput, 
  LayoutDashboard,
  Settings
} from 'lucide-react';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ProductManagement from './components/ProductManagement';
import BatchManagement from './components/BatchManagement';
import TransactionManagement from './components/TransactionManagement';
import UserManagement from './components/UserManagement';
import SettingsManagement from './components/SettingsManagement';
import { Product, StockBatch, Transaction, DashboardStats } from './types';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('inventory_token'));
  const [user, setUser] = useState<{ id: number; username: string; nama_lengkap: string } | null>(() => {
    const saved = localStorage.getItem('inventory_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Navigation and dynamic states
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Data lists
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);

  // Loadings
  const [dataLoading, setDataLoading] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  // Quick action cross-routing
  const [preSelectedProductId, setPreSelectedProductId] = useState<number | null>(null);
  const [activeTxDetailId, setActiveTxDetailId] = useState<number | null>(null);

  // Log in Success Handler
  const handleAuthSuccess = (newToken: string, newUser: { id: number; username: string; nama_lengkap: string }) => {
    setToken(newToken);
    setUser(newUser);
    setActiveTab('dashboard');
  };

  // Log out Handler
  const handleLogout = () => {
    localStorage.removeItem('inventory_token');
    localStorage.removeItem('inventory_user');
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
    setIsMobileMenuOpen(false);
  };

  // Check login validation on mount
  useEffect(() => {
    const checkAuthMe = async () => {
      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) {
          throw new Error('Sesi token kedaluwarsa.');
        }
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        console.warn('Auth check failed:', err);
        handleLogout();
      } finally {
        setAuthChecking(false);
      }
    };

    checkAuthMe();
  }, [token]);

  // Unified data fetch function
  const fetchAllData = async () => {
    if (!token) return;
    setDataLoading(true);
    try {
      // Parallel routing fetches
      const [resProd, resBatches, resTx, resStats] = await Promise.all([
        fetch('/api/barang', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/batches', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/transactions', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dashboard-stats', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (resProd.ok) {
        const data = await resProd.json();
        setProducts(data.data);
      }
      if (resBatches.ok) {
        const data = await resBatches.json();
        setBatches(data.data);
      }
      if (resTx.ok) {
        const data = await resTx.json();
        setTransactions(data.data);
      }
      if (resStats.ok) {
        const data = await resStats.json();
        setDashboardStats(data.data);
      }
    } catch (error) {
      console.error('Gagal mengambil data sistem pergudangan:', error);
    } finally {
      setDataLoading(false);
    }
  };

  // Re-fetch whenever tab changes or token changes
  useEffect(() => {
    if (token) {
      fetchAllData();
    }
  }, [token, activeTab]);

  // Quick addition action from dashboard warnings
  const handleQuickAddBatch = (productId: number) => {
    setPreSelectedProductId(productId);
    setActiveTab('batches');
  };

  // View traceability detail of transactions triggered from dashboard
  const handleViewTransactionDetail = (txId: number) => {
    setActiveTxDetailId(txId);
    setActiveTab('transactions');
  };

  if (authChecking) {
    return (
      <div id="app-auth-check-spinner" className="min-h-screen bg-slate-50 flex flex-col justify-center items-center gap-4">
        <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-medium text-sm">Menghubungkan ke sistem otentikasi gudang...</p>
      </div>
    );
  }

  // If not authenticated, render auth screen (Login/Register)
  if (!token) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  const mobileMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Data Barang', icon: Package },
    { id: 'batches', label: 'Stok Masuk (Batch)', icon: Boxes },
    { id: 'transactions', label: 'Transaksi Keluar', icon: FileOutput },
    { id: 'users', label: 'Manajemen User', icon: User },
    { id: 'settings', label: 'Sistem Pengaturan', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* 1. Desktop Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        onLogout={handleLogout} 
      />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen overflow-x-hidden">
        
        {/* Responsive Mobile Navigation Header */}
        <header className="bg-slate-900 md:hidden h-16 px-4 py-3 flex items-center justify-between border-b border-slate-800 shadow-md sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <Warehouse className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-white text-xs font-bold font-sans uppercase tracking-wide">Smart Inventory</span>
              <p className="text-[9px] text-blue-400 font-mono tracking-wider">FIFO CORE</p>
            </div>
          </div>

          <button
            id="btn-hamburger"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-slate-300 hover:text-white p-2 focus:outline-none touch-manipulation"
            aria-label="Buka Menu"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </header>

        {/* Mobile Navigation Drawer Overlay */}
        {isMobileMenuOpen && (
          <div id="mobile-menu-drawer" className="md:hidden fixed inset-0 z-55 flex">
            {/* Overlay background */}
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setIsMobileMenuOpen(false)}></div>
            
            {/* Drawer menu body */}
            <div className="relative flex flex-col w-64 bg-slate-900 border-r border-slate-800 py-6 px-4 shadow-2xl h-full animate-slideIn">
              <div className="flex items-center gap-2 mb-6">
                <Warehouse className="h-5 w-5 text-blue-500" />
                <span className="text-white font-bold tracking-wide uppercase text-xs">Smart Inventory</span>
              </div>

              {user && (
                <div className="mb-6 p-3 bg-slate-800/80 rounded-xl border border-slate-700/50 flex items-center gap-3">
                  <div className="bg-slate-700 p-1.5 rounded">
                    <User className="h-4 w-4 text-slate-300" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-white text-xs font-bold truncate">{user.nama_lengkap}</p>
                    <span className="text-[10px] text-blue-400 font-mono font-medium tracking-wide">Admin</span>
                  </div>
                </div>
              )}

              <nav className="flex-1 space-y-1">
                {mobileMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      id={`mobile-nav-${item.id}`}
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition duration-150 ${
                        isActive 
                          ? 'bg-blue-600 text-white font-semibold' 
                          : 'text-slate-300 hover:bg-slate-800/50'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <button
                id="mobile-btn-logout"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-850 transition"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Keluar Sistem</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. Render Area Components */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <Dashboard 
              stats={dashboardStats} 
              loading={dataLoading} 
              onQuickAddBatch={handleQuickAddBatch}
              onViewTransactionDetail={handleViewTransactionDetail}
            />
          )}

          {activeTab === 'products' && (
            <ProductManagement 
              products={products} 
              loading={dataLoading} 
              onRefresh={fetchAllData} 
              token={token} 
            />
          )}

          {activeTab === 'batches' && (
            <BatchManagement 
              batches={batches} 
              products={products} 
              loading={dataLoading} 
              onRefresh={fetchAllData} 
              token={token}
              preSelectedProductId={preSelectedProductId}
              clearPreSelectedProduct={() => setPreSelectedProductId(null)}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionManagement 
              transactions={transactions} 
              products={products} 
              loading={dataLoading} 
              onRefresh={fetchAllData} 
              token={token}
              activeTxDetailId={activeTxDetailId}
              setActiveTxDetailId={setActiveTxDetailId}
            />
          )}

          {activeTab === 'users' && (
            <UserManagement 
              token={token} 
            />
          )}

          {activeTab === 'settings' && (
            <SettingsManagement 
              onRefreshAllData={fetchAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
