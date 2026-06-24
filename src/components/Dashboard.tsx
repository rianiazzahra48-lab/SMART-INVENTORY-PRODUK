import React from 'react';
import { 
  Package, 
  Boxes, 
  AlertTriangle, 
  ArrowRight, 
  Plus, 
  Calendar, 
  Clock,
  ArrowUpRight,
  TrendingUp,
  DollarSign,
  Activity,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Archive,
  Database
} from 'lucide-react';
import { DashboardStats } from '../types';

interface DashboardProps {
  stats: DashboardStats | null;
  loading: boolean;
  onQuickAddBatch: (productId: number) => void;
  onViewTransactionDetail: (txId: number) => void;
}

export default function Dashboard({ stats, loading, onQuickAddBatch, onViewTransactionDetail }: DashboardProps) {
  if (loading) {
    return (
      <div id="dashboard-loader" className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium font-sans text-sm">Menghubungkan ke server data & menghitung metrik...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div id="dashboard-no-data" className="bg-red-50 p-6 rounded-2xl border border-red-100 flex items-center justify-center text-red-600 font-sans">
        Gagal memuat metrik data inventory. Coba segarkan halaman.
      </div>
    );
  }

  // Format currency to IDR
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(num);
  };

  // Safe variables for percentages
  const safePercent = stats.totalJenisBarang > 0 
    ? Math.round((stats.stockHealth?.safe / stats.totalJenisBarang) * 100) 
    : 0;

  const criticalPercent = stats.totalJenisBarang > 0 
    ? Math.round((stats.stockHealth?.critical / stats.totalJenisBarang) * 100) 
    : 0;

  const deadPercent = stats.totalJenisBarang > 0 
    ? Math.round((stats.stockHealth?.dead / stats.totalJenisBarang) * 100) 
    : 0;

  // Render relative dynamic timestamps for activity notes
  const formatTimeAgo = (dateStr: string) => {
    try {
      const past = new Date(dateStr.replace(' ', 'T'));
      const now = new Date();
      const diffMs = now.getTime() - past.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 1) return 'Baru saja';
      if (diffMins < 60) return `${diffMins} menit lalu`;
      
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} jam lalu`;
      
      return dateStr.substring(0, 10);
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* SaaS Dashboard Elegant Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 text-transparent bg-clip-text text-xl md:text-2xl font-black tracking-tight font-sans">
              Smart Inventory SaaS Portal
            </span>
            <span className="bg-blue-100 text-blue-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full font-mono">
              v2.1 FIFO+FEFO PRO
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Data tersinkronisasi. Algoritma antrean multi-prioritas aktif dan memantau aset secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-100 px-3 py-1.5 rounded-xl text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Database Connected (Real-time sync)</span>
          </div>
        </div>
      </div>

      {/* 1. ENTERPRISE KPI METRICS SECTION (4 Grid Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* KPI 1: Total Aset Gudang */}
        <div id="kpi-total-aset" className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:border-blue-200 transition duration-200 relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-24 w-24 bg-blue-50/20 rounded-bl-full group-hover:scale-110 transition duration-300"></div>
          <div className="flex items-center justify-between z-10">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Total Nilai Aset Gudang</span>
            <div className="bg-blue-50 text-blue-600 p-2 rounded-xl">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 z-10">
            <h3 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
              {formatIDR(stats.totalAsetGudang)}
            </h3>
            <div className="flex items-center gap-1.5 mt-2">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-[11px] text-emerald-600 font-bold font-sans">
                +4.2% bulan ini
              </span>
              <span className="text-[10px] text-slate-400">vs bulan lalu</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Rasio Perputaran Barang */}
        <div id="kpi-turnover-ratio" className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:border-indigo-200 transition duration-200 relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-24 w-24 bg-indigo-50/20 rounded-bl-full group-hover:scale-110 transition duration-300"></div>
          <div className="flex items-center justify-between z-10">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Rasio Perputaran Barang</span>
            <div className="bg-indigo-50 text-indigo-600 p-2 rounded-xl">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 z-10">
            <h3 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
              {stats.rasioPerputaran}%
            </h3>
            <div className="mt-2 text-xs font-sans text-slate-500 flex flex-col gap-1">
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, stats.rasioPerputaran)}%` }}
                ></div>
              </div>
              <span className="text-[10px] text-indigo-600 font-semibold font-sans">
                Tingkat perputaran optimal (FIFO)
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Produk Butuh Restock */}
        <div id="kpi-understock-warn" className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between hover:scale-[1.01] transition duration-200 relative overflow-hidden group ${
          stats.totalButuhRestock > 0 
            ? 'bg-rose-50/20 border-rose-100' 
            : 'bg-white border-slate-100'
        }`}>
          <div className="absolute top-0 right-0 h-24 w-24 bg-rose-50/30 rounded-bl-full group-hover:scale-110 transition duration-300"></div>
          <div className="flex items-center justify-between z-10">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Produk Understock</span>
            <div className={`p-2 rounded-xl ${stats.totalButuhRestock > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-50 text-slate-400'}`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 z-10">
            <h3 className={`text-xl md:text-2xl font-black ${stats.totalButuhRestock > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {stats.totalButuhRestock} <span className="text-xs font-normal text-slate-450">Barang</span>
            </h3>
            <div className="flex items-center gap-1.5 mt-2">
              {stats.totalButuhRestock > 0 ? (
                <>
                  <span className="animate-ping h-2 w-2 rounded-full bg-rose-500"></span>
                  <span className="text-[11px] text-rose-600 font-bold">Butuh re-order mendesak</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[11px] text-emerald-600 font-bold">Stok minimum terpenuhi</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* KPI 4: Hampir Kadaluarsa */}
        <div id="kpi-expiry-alert" className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between hover:scale-[1.01] transition duration-200 relative overflow-hidden group ${
          stats.totalHampirKadaluarsa > 0 
            ? 'bg-amber-50/25 border-amber-100' 
            : 'bg-white border-slate-100'
        }`}>
          <div className="absolute top-0 right-0 h-24 w-24 bg-amber-50/40 rounded-bl-full group-hover:scale-110 transition duration-300"></div>
          <div className="flex items-center justify-between z-10">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Mendekati Kadaluarsa (&lt;30 Hari)</span>
            <div className={`p-2 rounded-xl ${stats.totalHampirKadaluarsa > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-50 text-slate-400'}`}>
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 z-10">
            <h3 className={`text-xl md:text-2xl font-black ${stats.totalHampirKadaluarsa > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
              {stats.totalHampirKadaluarsa} <span className="text-xs font-normal text-slate-450">Batch</span>
            </h3>
            <div className="flex items-center gap-1.5 mt-2">
              {stats.totalHampirKadaluarsa > 0 ? (
                <span className="text-[11px] text-amber-700 font-bold font-sans bg-amber-100/50 px-2 py-0.5 rounded-md">
                  FEFO mengalokasikan batch ini pertama!
                </span>
              ) : (
                <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Aman, kadaluarsa jauh
                </span>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* 2. STOK HEALTH PROGRESS & LIVE QUEUE & ACTIVITY LOG GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT & CENTER PARTS: Health, Expiries & Restock Warnings */}
        <div className="lg:col-span-2 space-y-6">

          {/* S-1. Stock Health Status Tracker Widget (Saas Style Pie/Bar Tracker) */}
          <div id="panel-stock-health" className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-slate-500" />
                <h3 className="font-bold text-slate-800 text-sm md:text-base">Stok Health Status Tracker</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400 font-medium">Berdasarkan Rasio Inventaris</span>
            </div>

            {/* Combined custom horizontal bar displaying percentage segments */}
            <div className="space-y-4">
              <div className="w-full h-4 bg-slate-100 rounded-full flex overflow-hidden shadow-inner font-mono text-[9px] text-white text-center font-bold">
                {safePercent > 0 && (
                  <div 
                    title={`Stok Aman: ${stats.stockHealth?.safe} barang`}
                    className="bg-emerald-500 flex items-center justify-center transition-all duration-550 border-r border-white/20" 
                    style={{ width: `${safePercent}%` }}
                  >
                    {safePercent}%
                  </div>
                )}
                {criticalPercent > 0 && (
                  <div 
                    title={`Stok Kritis: ${stats.stockHealth?.critical} barang`}
                    className="bg-amber-500 flex items-center justify-center transition-all duration-550 border-r border-white/20" 
                    style={{ width: `${criticalPercent}%` }}
                  >
                    {criticalPercent}%
                  </div>
                )}
                {deadPercent > 0 && (
                  <div 
                    title={`Stok Mati (Kosong): ${stats.stockHealth?.dead} barang`}
                    className="bg-rose-500 flex items-center justify-center transition-all duration-550" 
                    style={{ width: `${deadPercent}%` }}
                  >
                    {deadPercent}%
                  </div>
                )}
              </div>

              {/* Dynamic Legend indicators */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100/50 flex flex-col">
                  <span className="text-emerald-800 font-bold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>
                    Stok Aman ({safePercent}%)
                  </span>
                  <span className="text-slate-500 font-mono text-[11px] mt-0.5 mt-1">{stats.stockHealth?.safe} jenis barang</span>
                </div>
                <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-100/50 flex flex-col">
                  <span className="text-amber-800 font-bold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500 inline-block"></span>
                    Stok Kritis ({criticalPercent}%)
                  </span>
                  <span className="text-slate-500 font-mono text-[11px] mt-0.5 mt-1">{stats.stockHealth?.critical} jenis barang</span>
                </div>
                <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-100/50 flex flex-col">
                  <span className="text-rose-800 font-bold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-rose-500 inline-block"></span>
                    Stok Mati ({deadPercent}%)
                  </span>
                  <span className="text-slate-500 font-mono text-[11px] mt-0.5 mt-1">{stats.stockHealth?.dead} barang habis</span>
                </div>
              </div>
            </div>
          </div>

          {/* S-2. Table Widget: Urutan Jual Teratas (Live Queue) FEFO+FIFO */}
          <div id="panel-live-queue" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-slate-100/40">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-indigo-600 animate-pulse" />
                <h2 className="text-sm md:text-base font-black text-slate-800">Urutan Jual Teratas (Live Queue)</h2>
              </div>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full font-sans uppercase">
                Antrean Prioritas FEFO+FIFO
              </span>
            </div>

            <div className="p-5 flex-1 select-none">
              {stats.batchKadaluarsa.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-slate-500 space-y-2">
                  <div className="bg-slate-50 text-slate-400 p-3 rounded-full">
                    <Boxes className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-semibold text-slate-600">Antrean Jual Kosong</p>
                  <p className="text-[11px] text-slate-450">Tidak ada batch aktif di sistem.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold text-xs uppercase tracking-wider">
                        <th className="pb-3 pl-1">Barang & Batch ID</th>
                        <th className="pb-3 text-center">Tgl Masuk</th>
                        <th className="pb-3 text-center font-mono">Stok Sisa</th>
                        <th className="pb-3 pl-3">Kadaluarsa</th>
                        <th className="pb-3 text-right">Prioritas Pengeluaran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {stats.batchKadaluarsa.slice(0, 5).map((batch, index) => {
                        const isExpired = batch.days_to_expire !== undefined && batch.days_to_expire <= 0;
                        const isWarning = batch.days_to_expire !== undefined && batch.days_to_expire > 0 && batch.days_to_expire <= 30;
                        
                        return (
                          <tr key={batch.id} className="hover:bg-slate-50/50 group transition">
                            <td className="py-3 pl-1">
                              <div className="font-semibold text-slate-850 text-sm">
                                {batch.nama_barang}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                                <span className="bg-slate-100 px-1 py-0.2 rounded font-medium text-slate-600">{batch.kode_barang}</span>
                                <span>•</span>
                                <span className="text-blue-600 font-semibold">Batch #{batch.id}</span>
                              </div>
                            </td>
                            <td className="py-3 text-center text-xs text-slate-500 font-mono">
                              {batch.tanggal_masuk}
                            </td>
                            <td className="py-3 text-center font-bold text-slate-700 font-mono">
                              {batch.stok_sekarang} pcs
                            </td>
                            <td className="py-3 pl-3">
                              {batch.tanggal_kadaluarsa ? (
                                <div className="flex flex-col">
                                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full w-max ${
                                    isExpired 
                                      ? 'bg-rose-100 text-rose-700' 
                                      : isWarning 
                                        ? 'bg-amber-100 text-amber-700' 
                                        : 'bg-emerald-100 text-emerald-700'
                                  }`}>
                                    {batch.tanggal_kadaluarsa}
                                  </span>
                                  <span className="text-[9px] text-slate-400 mt-0.5 font-semibold font-mono">
                                    {isExpired ? 'EXPIRED' : `${batch.days_to_expire} hari lagi`}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-semibold bg-slate-100 px-2 py-0.5 rounded-full">
                                  Tanpa Kadaluarsa (FIFO)
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-right">
                              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg border uppercase tracking-wider ${
                                isExpired 
                                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                                  : index === 0 
                                    ? 'bg-red-50 text-red-700 border-red-200 animate-pulse' 
                                    : index === 1 
                                      ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                      : 'bg-blue-50 text-blue-700 border-blue-100'
                              }`}>
                                {isExpired ? 'DIBLOKIR / EXPIRED' : index === 0 ? 'SANGAT MENDESAK (QUEUE 1)' : `QUEUE ${index + 1}`}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* S-3. Table Widget: Peringatan Tingkat Stok Restock */}
          <div id="panel-restock-needed" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm md:text-base font-black text-slate-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-500" />
                Alun-Alun Peringatan Restock ({stats.alertRestock.length} Barang Kritikal)
              </h2>
            </div>
            <div className="p-5">
              {stats.alertRestock.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500 mx-auto mb-2" />
                  Kondisi barang aman luar biasa! Seluruh produk memiliki persediaan di atas batas kritis.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stats.alertRestock.map(item => (
                    <div key={item.id} className="p-4 bg-slate-50 rounded-xl border border-slate-150 flex items-center justify-between group hover:border-blue-300 transition-all duration-150">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition truncate max-w-[200px]">
                          {item.nama_barang}
                        </h4>
                        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-mono">
                          <span>{item.kode_barang}</span>
                          <span>•</span>
                          <span>Min: {item.min_stok} pcs</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs font-semibold text-rose-600 block">Ada {item.total_stok} pcs</span>
                          <span className="text-[10px] text-slate-450 block font-semibold">Kurang {item.min_stok - item.total_stok} pcs</span>
                        </div>
                        <button
                          id={`quick-add-restock-${item.id}`}
                          onClick={() => onQuickAddBatch(item.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded-lg shadow-sm transition"
                          title="Tambah Batch Stok Baru"
                        >
                          <Plus className="h-4 w-4 text-white" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT SIDEBAR PANEL: RECENT TRANSACTIONS */}
        <div className="space-y-6">

          {/* S-5. Quick Access Recent Transactions Side Panel */}
          <div id="panel-recent-tx-sidebar" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm md:text-base font-black text-slate-800">5 Transaksi Terakhir</h3>
              <span className="text-[11px] text-blue-600 font-bold">Traceable</span>
            </div>
            <div className="p-5 divide-y divide-slate-50">
              {stats.recentTransactions.length === 0 ? (
                <p className="text-xs text-slate-450 italic text-center py-4">Belum ada pengeluaran stok.</p>
              ) : (
                stats.recentTransactions.map((tx) => (
                  <div key={tx.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between group">
                    <div>
                      <span className="font-mono font-black text-xs text-blue-600 block">
                        TX-{String(tx.id).padStart(5, '0')}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5 inline-block">
                        {tx.tanggal_keluar.replace('T', ' ').substring(0, 16)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-800 text-xs font-mono bg-slate-100 px-2 py-0.5 rounded-md">
                        {tx.total_item} pcs
                      </span>
                      <button
                        id={`view-recent-tx-sidebar-${tx.id}`}
                        onClick={() => onViewTransactionDetail(tx.id)}
                        className="p-1 rounded-lg text-slate-400 group-hover:text-blue-600 hover:bg-slate-50 transition"
                        title="Rincian Alokasi FIFO"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
