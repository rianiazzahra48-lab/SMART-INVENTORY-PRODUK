import React, { useState, useEffect } from 'react';
import { User, Shield, Clock, Search, RefreshCw, UserCheck2, ClipboardList } from 'lucide-react';

interface UserAccount {
  id: number;
  username: string;
  nama_lengkap: string;
  created_at: string;
}

interface UserManagementProps {
  token: string | null;
}

export default function UserManagement({ token }: UserManagementProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchUsers = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Gagal mengambil daftar pengguna.');
      }
      const data = await res.json();
      setUsers(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Gagal tersambung ke server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  // Filter products by search query
  const filteredUsers = users.filter(usr => 
    usr.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
    usr.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header and Sync */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-600" />
            Manajemen Akun User (Admin Gudang)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Hak akses administrasi terbatas hanya untuk pengguna terdaftar di bawah ini.
          </p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition border border-slate-200 rounded-xl text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Segarkan Data
        </button>
      </div>

      {loading && users.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-xl">
          Error: {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* User list pane (Grid layout) */}
          <div className="lg:col-span-3 space-y-4">
            
            {/* Search Input Bar */}
            <div className="flex items-center gap-2 bg-white px-4 py-3 rounded-xl border border-slate-100 shadow-xs">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input 
                type="text" 
                placeholder="Cari user berdasarkan username atau nama lengkap..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>

            {/* User List Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUsers.length === 0 ? (
                <div className="md:col-span-2 text-center py-12 bg-white rounded-2xl border border-slate-100 text-slate-400 text-sm">
                  Tidak ada pengguna ditemukan.
                </div>
              ) : (
                filteredUsers.map((usr) => (
                  <div key={usr.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
                    <div className="bg-gradient-to-tr from-blue-100 to-indigo-100 text-blue-700 p-3 rounded-xl shrink-0">
                      <User className="h-6 w-6" />
                    </div>
                    <div className="space-y-2 flex-1">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm md:text-base leading-tight">
                          {usr.nama_lengkap}
                        </h4>
                        <span className="text-[11px] text-slate-400 font-mono mt-0.5 inline-block">
                          ID Registrasi: #{String(usr.id).padStart(3, '0')}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="text-[10px] font-bold font-sans bg-blue-50 text-blue-600 px-2 py-0.5 rounded border border-blue-100/50">
                          Username: @{usr.username}
                        </span>
                        <span className="text-[10px] font-bold font-sans bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100/50">
                          Role: Admin Gudang
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1 border-t border-slate-50">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Terdaftar: {new Date(usr.created_at).toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>

          {/* Security & Access Info Panel */}
          <div className="space-y-4">
            <div className="bg-slate-900 text-slate-300 p-5 rounded-2xl border border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-400" />
                <h4 className="font-bold text-white text-sm">Prinsip Keamanan Sistem</h4>
              </div>
              
              <ul className="space-y-3 text-xs leading-relaxed text-slate-400">
                <li className="flex gap-2">
                  <span className="h-1.5 w-1.5 bg-blue-400 rounded-full shrink-0 mt-1.5"></span>
                  <span><strong>Enkripsi Otentikasi:</strong> Token sesi terenkripsi menggunakan algoritma JWT yang diverifikasi ketat di gateway API.</span>
                </li>
                <li className="flex gap-2">
                  <span className="h-1.5 w-1.5 bg-blue-400 rounded-full shrink-0 mt-1.5"></span>
                  <span><strong>Audit Trails:</strong> Setiap pembuatan transaksi atau modifikasi stok batch dilacak nama Admin yang sedang bertugas secara permanen.</span>
                </li>
                <li className="flex gap-2">
                  <span className="h-1.5 w-1.5 bg-blue-400 rounded-full shrink-0 mt-1.5"></span>
                  <span><strong>Akses Tunggal:</strong> Saat ini sistem dikonfigurasi dengan otorisasi role terpusat "Admin Gudang" guna efisiensi distribusi barang.</span>
                </li>
              </ul>
            </div>
            
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3">
              <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl">
                <UserCheck2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Metrik Akun Aktif</p>
                <h4 className="text-xl font-black text-slate-800 leading-tight mt-0.5">
                  {users.length} Akun Admin
                </h4>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
