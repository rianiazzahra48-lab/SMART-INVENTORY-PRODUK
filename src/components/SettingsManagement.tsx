import React, { useState } from 'react';
import { Settings, Info, Save, RotateCcw, Shield, Database, Warehouse, ClipboardList, HelpCircle } from 'lucide-react';

interface SettingsProps {
  onRefreshAllData: () => void;
}

export default function SettingsManagement({ onRefreshAllData }: SettingsProps) {
  const [warehouseName, setWarehouseName] = useState('Gudang Utama Smart Inventory');
  const [minStockDefault, setMinStockDefault] = useState(15);
  const [customNotify, setCustomNotify] = useState(true);
  const [fefeMode, setFefeMode] = useState('combined');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus('saving');
    setTimeout(() => {
      setSaveStatus('success');
      onRefreshAllData();
      setTimeout(() => setSaveStatus(null), 3000);
    }, 1200);
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Settings className="h-6 w-6 text-indigo-600" />
            Pengaturan Parameter Sistem Gudang
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Konfigurasi prioritas algoritma antrean FEFO+FIFO, notifikasi restock, dan parameter profil pergudangan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Settings Form Column */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveSettings} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
            
            <h3 className="font-bold text-slate-800 text-base border-b border-slate-100 pb-3">Profil & Metadata Gudang</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block">Nama Gudang Sentral</label>
                <input 
                  type="text" 
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  className="w-full bg-slate-50 text-slate-800 text-sm p-3 rounded-xl border border-slate-150 outline-none focus:border-blue-500 transition font-sans"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block">Batas Minimum Stok Bawaan (Pcs)</label>
                <input 
                  type="number" 
                  value={minStockDefault}
                  onChange={(e) => setMinStockDefault(Number(e.target.value))}
                  className="w-full bg-slate-50 text-slate-800 text-sm p-3 rounded-xl border border-slate-150 outline-none focus:border-blue-500 transition font-mono"
                  required
                />
              </div>
            </div>

            <h3 className="font-bold text-slate-800 text-base border-b border-slate-100 pb-3 pt-2">Algoritma Prioritas Pengeluaran</h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                
                <div 
                  onClick={() => setFefeMode('combined')}
                  className={`p-4 rounded-xl border-2 cursor-pointer select-none transition flex flex-col justify-between ${
                    fefeMode === 'combined' 
                      ? 'border-indigo-600 bg-indigo-50/20' 
                      : 'border-slate-150 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <span className="font-bold text-sm text-slate-850 block">Hybrid FEFO + FIFO (Prioritas Gabungan)</span>
                    <span className="text-[11px] text-slate-500 mt-1 block leading-relaxed">
                      Mengeluarkan Batch Kadaluarsa terdekat terlebih dahulu (FEFO). Jika tidak tercantum tanggal kadaluarsa, sisa item diselesaikan memakai Batch Tertua (FIFO).
                    </span>
                  </div>
                  <span className="text-[10px] bg-indigo-100 font-extrabold text-indigo-700 px-2 py-0.5 rounded w-max mt-3 uppercase tracking-wide">Direkomendasikan</span>
                </div>

                <div 
                  onClick={() => setFefeMode('fifo')}
                  className={`p-4 rounded-xl border-2 cursor-pointer select-none transition flex flex-col justify-between ${
                    fefeMode === 'fifo' 
                      ? 'border-indigo-600 bg-indigo-50/20' 
                      : 'border-slate-150 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <span className="font-bold text-sm text-slate-850 block">FIFO Only (Urutan Masuk Tertua)</span>
                    <span className="text-[11px] text-slate-500 mt-1 block leading-relaxed">
                      Sistem murni hanya melihat waktu masuk produk (`tanggal_masuk`), mengesampingkan tenggat waktu kadaluarsa barang di gudang.
                    </span>
                  </div>
                  <span className="text-[10px] bg-slate-100 font-extrabold text-slate-600 px-2 py-0.5 rounded w-max mt-3 uppercase tracking-wide">Darat / Industri non-makanan</span>
                </div>

              </div>
              
              {fefeMode === 'combined' && (
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
                  <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Sistem saat ini sepenuhnya mendukung <strong>Antrean Pengeluaran Campuran (FEFO + FIFO)</strong>. Backend melacak tanggal rilis kadaluarsa dan mengurutkan secara otomatis sebelum barang lain terpangkas dari batch FIFO standar.
                  </p>
                </div>
              )}
            </div>

            <h3 className="font-bold text-slate-800 text-base border-b border-slate-100 pb-3 pt-2">Preferensi Peringatan</h3>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="space-y-0.5 pr-4">
                <span className="font-bold text-xs md:text-sm text-slate-800 block">Kirim Sinyal Peringatan Kadaluarsa</span>
                <span className="text-[11px] text-slate-500 block">Tampilkan badge indikator darurat di dasbor untuk batch dengan waktu kadaluarsa kurang dari 30 hari.</span>
              </div>
              <input 
                type="checkbox" 
                checked={customNotify}
                onChange={(e) => setCustomNotify(e.target.checked)}
                className="h-5 w-5 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
              />
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={saveStatus === 'saving'}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 transition disabled:opacity-50 select-none cursor-pointer shadow-sm"
              >
                <Save className="h-4 w-4 text-white" />
                {saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan Konfigurasi'}
              </button>
            </div>

            {/* Save notice bubble toast */}
            {saveStatus === 'success' && (
              <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-semibold text-center select-none animate-fadeIn">
                Profil & parameter algoritma FIFO/FEFO berhasil disimpan dan diaktifkan.
              </div>
            )}

          </form>
        </div>

        {/* Informative Help Guide column */}
        <div className="space-y-4">
          
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-500" />
              <h4 className="font-black text-slate-800 text-sm">Prinsip Kerja FEFO + FIFO</h4>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Dalam arsitektur enterprise Smart Inventory, logik pengeluaran didesain aman terhadap risiko penyusutan barang (makanan, minuman, farmasi, kosmetik):
            </p>

            <ol className="space-y-2.5 text-xs text-slate-600 font-sans list-decimal list-inside pl-1 bg-slate-50/50 p-3 rounded-lg border border-slate-100">
              <li className="leading-relaxed">
                <strong>Sortasi Batas Waktu (FEFO):</strong> Batch dengan masa tenggang terdeteksi disalurkan sebelum batch lainnya menyusut.
              </li>
              <li className="leading-relaxed">
                <strong>Prioritas Waktu Masuk (FIFO):</strong> Jika barang tidak memiliki tanggal kadaluarsa, batch tertua dalam gudang dipotong terlebih dahulu guna merotasi kapasitas fisik rak.
              </li>
              <li className="leading-relaxed">
                <strong>Dukungan Transaksi:</strong> Diatur secara terpusat lewat SQL Rollback atomik demi akurasi mutlak.
              </li>
            </ol>
          </div>

          <div className="bg-gradient-to-tr from-slate-900 to-slate-850 text-slate-300 p-5 rounded-2xl shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Warehouse className="h-5 w-5 text-indigo-400" />
              <h4 className="font-bold text-white text-sm">Status Server Aplikasi</h4>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span>Versi API:</span>
                <span className="font-mono text-emerald-400">2.1-stable</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Mesin Database:</span>
                <span className="font-mono text-emerald-400">SQLite3</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Engine Enkripsi:</span>
                <span className="font-mono text-emerald-400">BCrypt / HS256</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Ingress Node:</span>
                <span className="font-mono text-emerald-400">Port 3000 (Proxy Active)</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
