import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  Boxes,
  FileOutput, 
  LogOut, 
  User, 
  Warehouse,
  ShieldAlert,
  Settings
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: { username: string; nama_lengkap: string } | null;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard Portal', icon: LayoutDashboard },
    { id: 'products', label: 'Master Barang (CRUD)', icon: Package },
    { id: 'batches', label: 'Stok Masuk (Batch)', icon: Boxes },
    { id: 'transactions', label: 'Transaksi Keluar', icon: FileOutput },
    { id: 'users', label: 'Manajemen User', icon: User },
    { id: 'settings', label: 'Sistem Pengaturan', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-950 text-slate-300 md:flex flex-col h-screen fixed left-0 top-0 shadow-2xl border-r border-slate-900 z-30 hidden">
      {/* Brand area */}
      <div className="p-6 border-b border-slate-900 flex items-center gap-3">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-2.5 rounded-xl shadow-lg">
          <Warehouse className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-black leading-tight tracking-wide text-xs font-sans uppercase">Smart Inventory</h1>
          <span className="text-[9px] text-blue-500 font-extrabold tracking-wider uppercase font-mono bg-blue-950 px-1.5 py-0.2 rounded mt-0.5 inline-block">FIFO & FEFO AI</span>
        </div>
      </div>

      {/* User profile area */}
      {user && (
        <div className="p-4 mx-4 my-4 bg-slate-900/60 rounded-2xl border border-slate-900 flex items-center gap-3 shadow-inner">
          <div className="bg-slate-800 p-2 rounded-xl text-slate-300 shrink-0 border border-slate-700/30">
            <User className="h-5 w-5 text-blue-400" />
          </div>
          <div className="overflow-hidden">
            <p className="text-white text-xs font-bold truncate">{user.nama_lengkap}</p>
            <span className="text-[9px] text-blue-400 font-mono uppercase bg-blue-950/80 border border-blue-900/50 px-1.5 py-0.2 rounded tracking-wide font-extrabold">Admin Gudang</span>
          </div>
        </div>
      )}

      {/* Navigation menu */}
      <nav id="sidebar-nav" className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              id={`nav-${item.id}`}
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 text-left select-none cursor-pointer ${
                isActive 
                  ? 'bg-blue-600 text-white font-black shadow-md' 
                  : 'hover:bg-slate-900 text-slate-400 hover:text-slate-200'
               }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 transition ${isActive ? 'text-white' : 'text-slate-450'}`} />
              <span className="font-sans tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-slate-900/80">
        <button
          id="btn-logout"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition duration-200 text-left select-none cursor-pointer"
        >
          <LogOut className="h-4.5 w-4.5 text-slate-450 shrink-0" />
          <span className="font-sans">Keluar Sistem</span>
        </button>
      </div>
    </aside>
  );
}
