import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  X, 
  Check, 
  AlertCircle, 
  Calendar, 
  Eye, 
  Trash2, 
  Layers, 
  Clock, 
  ShoppingBag,
  ListPlus,
  ArrowRight
} from 'lucide-react';
import { Transaction, Product, TransactionDetail } from '../types';

interface TransactionManagementProps {
  transactions: Transaction[];
  products: Product[];
  loading: boolean;
  onRefresh: () => void;
  token: string;
  // Triggered when clicking 'Lacak FIFO'
  activeTxDetailId: number | null;
  setActiveTxDetailId: (id: number | null) => void;
}

interface NewTxItem {
  barang_id: string;
  qty: string;
}

export default function TransactionManagement({ 
  transactions, 
  products, 
  loading, 
  onRefresh, 
  token,
  activeTxDetailId,
  setActiveTxDetailId
}: TransactionManagementProps) {

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [txDetail, setTxDetail] = useState<(Transaction & { details?: TransactionDetail[] }) | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // New transaction form
  const [tanggalKeluar, setTanggalKeluar] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [items, setItems] = useState<NewTxItem[]>([{ barang_id: '', qty: '1' }]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // Fetch individual details when requested
  const handleViewDetail = async (txId: number) => {
    setActiveTxDetailId(txId);
    setDetailLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/transactions/${txId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat rincian transaksi.');
      }
      setTxDetail(data.data);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailModal = () => {
    setActiveTxDetailId(null);
    setTxDetail(null);
  };

  const openAddModal = () => {
    const today = new Date();
    // Default YYYY-MM-DDTHH:mm format for datetime-local
    const pad = (n: number) => String(n).padStart(2, '0');
    const localDateTime = `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}T${pad(today.getHours())}:${pad(today.getMinutes())}`;
    
    setTanggalKeluar(localDateTime);
    setKeterangan('');
    setItems([{ barang_id: '', qty: '1' }]);
    setErrorMsg('');
    setSuccessMsg('');
    setIsAddOpen(true);
  };

  // Add a line item row
  const addLineItem = () => {
    setItems([...items, { barang_id: '', qty: '1' }]);
  };

  // Remove a line item row
  const removeLineItem = (index: number) => {
    if (items.length === 1) return;
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  // Update a line item row values
  const updateLineItem = (index: number, key: keyof NewTxItem, value: string) => {
    const newItems = [...items];
    newItems[index][key] = value;
    setItems(newItems);
  };

  // Real-time aggregate validation per product row inside items
  const checkStockAndGetErrors = (): { hasErrors: boolean; message: string } => {
    // Collect and aggregate requested quantities per product
    const aggregateReq: { [id: string]: number } = {};
    
    for (let i = 0; i < items.length; i++) {
      const { barang_id, qty } = items[i];
      if (!barang_id) continue;
      
      const targetQty = Number(qty);
      if (isNaN(targetQty) || targetQty <= 0) {
        return { hasErrors: true, message: `Baru baris ke-${i + 1}: Kuantitas unit harus di atas 0.` };
      }

      aggregateReq[barang_id] = (aggregateReq[barang_id] || 0) + targetQty;
    }

    // Compare with actual stocks
    for (const prodIdStr in aggregateReq) {
      const pid = Number(prodIdStr);
      const reqQty = aggregateReq[prodIdStr];
      const product = products.find(p => p.id === pid);

      if (product) {
        const available = product.total_stok || 0;
        if (reqQty > available) {
          return { 
            hasErrors: true, 
            message: `Stok "${product.nama_barang}" kurang! Diminta total: ${reqQty} pcs, tetapi stok gudang saat ini hanya sisa: ${available} pcs.` 
          };
        }
      }
    }

    return { hasErrors: false, message: '' };
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Pre-validate
    const authStock = checkStockAndGetErrors();
    if (authStock.hasErrors) {
      setErrorMsg(authStock.message);
      return;
    }

    // Verify all products selected
    const unselected = items.some(item => !item.barang_id);
    if (unselected) {
      setErrorMsg('Semua baris barang wajib dipilih.');
      return;
    }

    setSubmitLoading(true);

    try {
      const formattedItems = items.map(i => ({
        barang_id: Number(i.barang_id),
        qty: Number(i.qty)
      }));

      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tanggal_keluar: tanggalKeluar ? new Date(tanggalKeluar).toISOString() : new Date().toISOString(),
          keterangan: keterangan.trim(),
          items: formattedItems
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Pemberitahuan: Transaksi gagal dilakukan.');
      }

      setSuccessMsg('Transaksi berhasil diproses! Stok terpotong secara FIFO.');
      onRefresh();
      setTimeout(() => setIsAddOpen(false), 900);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  // Triggers detail fetch on load if activeTxDetailId passed from Dashboard click
  React.useEffect(() => {
    if (activeTxDetailId) {
      handleViewDetail(activeTxDetailId);
    }
  }, [activeTxDetailId]);

  const filteredTransactions = transactions.filter(t => {
    const term = searchTerm.toLowerCase();
    const idStr = `tx-${String(t.id).padStart(5, '0')}`;
    return (
      idStr.includes(term) ||
      (t.keterangan && t.keterangan.toLowerCase().includes(term))
    );
  });

  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(num);
  };

  const validation = checkStockAndGetErrors();

  return (
    <div className="space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Transaksi Keluar (FIFO)</h1>
          <p className="text-slate-500 text-sm">Catat transaksi pengeluaran barang dan lacak alokasi pemotongan batch stok secara real-time berdasarkan tanggal masuk tertua.</p>
        </div>
        <button
          id="btn-add-transaction"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md cursor-pointer transition transform active:scale-95 shrink-0"
        >
          <Plus className="h-4.5 w-4.5" /> Buat Transaksi Keluar
        </button>
      </div>

      {/* Search Filter bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            id="input-search-transaction"
            type="text"
            placeholder="Cari berdasarkan ID Transaksi atau keterangan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 text-slate-800 transition"
          />
        </div>
        <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5 shrink-0">
          <Layers className="h-4.5 w-4.5 text-blue-500" /> Pelacakan Presisi FIFO Sesi Aktif
        </div>
      </div>

      {/* Main Transactions List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div id="tx-table-loader" className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="h-8 w-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-medium text-slate-400">Membuat riwayat pengeluaran barang...</span>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div id="tx-table-empty" className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-3">
            <div className="bg-slate-50 text-slate-400 p-4 rounded-full">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <p className="text-sm font-semibold text-slate-600">Tidak ada riwayat transaksi</p>
            <p className="text-xs text-slate-400">Silakan tambahkan transaksi pengeluaran barang baru untuk divalidasi sistem FIFO.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3 px-6">ID Transaksi</th>
                  <th className="py-3 px-6">Tanggal & Waktu Keluar</th>
                  <th className="py-3 px-6 text-center">Total Item Keluar</th>
                  <th className="py-3 px-6">Keterangan</th>
                  <th className="py-3 px-6 text-right">Opsi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition duration-150">
                    <td className="py-4 px-6">
                      <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100/50">
                        TX-{String(tx.id).padStart(5, '0')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500 font-mono text-sm">
                      {tx.tanggal_keluar.replace('T', ' ').substring(0, 16)}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200/50">
                        {tx.total_item} pcs
                      </span>
                    </td>
                    <td className="py-4 px-6 max-w-xs truncate font-medium text-slate-600 text-sm">
                      {tx.keterangan || <span className="text-slate-400 italic">Tidak ada keterangan</span>}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        id={`btn-view-tx-detail-${tx.id}`}
                        onClick={() => handleViewDetail(tx.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg shadow-sm transition"
                      >
                        <Eye className="h-3.5 w-3.5" /> Lacak Alokasi FIFO
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: DETAIL TRANSAKSI & FIFO AUDITING TRACEABILITY */}
      {txDetail && (
        <div id="modal-tx-detail" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-[10px] font-bold text-blue-600 tracking-wider uppercase font-mono bg-blue-50 px-2 py-0.5 rounded">Rincian Riwayat & Audit FIFO</span>
                <h3 className="text-base font-bold text-slate-800 mt-1">Struk Transaksi TX-{String(txDetail.id).padStart(5, '0')}</h3>
              </div>
              <button 
                id="btn-close-tx-detail"
                onClick={closeDetailModal} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-white border border-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-slate-700 font-sans">
              {/* Header meta */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-100/80">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Tanggal Keluar</span>
                  <p className="font-mono mt-0.5 font-semibold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-500" /> {txDetail.tanggal_keluar.replace('T', ' ').substring(0, 16)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Total Volume Out</span>
                  <p className="font-mono mt-0.5 font-bold text-blue-600 text-base">
                    {txDetail.total_item} pcs
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Catatan Keterangan</span>
                  <p className="mt-0.5 text-slate-600 italic">
                    {txDetail.keterangan || "Tidak ada keterangan tambahan."}
                  </p>
                </div>
              </div>

              {/* FIFO Allocation list */}
              <div>
                <div className="flex items-center gap-1.5 mb-3">
                  <Clock className="h-4.5 w-4.5 text-blue-500 shrink-0" />
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-xs">Jejak Pemotongan Stok (Algoritma FIFO)</h4>
                </div>

                {detailLoading ? (
                  <div className="text-center py-6 text-slate-400">Memuat analisis FIFO...</div>
                ) : !txDetail.details || txDetail.details.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 italic">Audit FIFO tidak ditemukan untuk transaksi ini.</div>
                ) : (
                  <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold border-b border-slate-100 uppercase tracking-wider">
                          <th className="py-2.5 px-4">Nama Barang (Kode)</th>
                          <th className="py-2.5 px-4 text-center">Batch Terpotong</th>
                          <th className="py-2.5 px-4 text-center">Tanggal Masuk Batch</th>
                          <th className="py-2.5 px-4 text-right">Harga Beli / unit</th>
                          <th className="py-2.5 px-4 text-center text-blue-600 font-bold">Qty Diambil (FIFO)</th>
                          <th className="py-2.5 px-4 text-right">Subtotal Beli</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {txDetail.details.map((det) => {
                          const subtotal = det.qty_diambil * (det.harga_beli || 0);
                          return (
                            <tr key={det.id} className="hover:bg-slate-50/50">
                              <td className="py-3 px-4 font-semibold text-slate-700">
                                <div className="text-sm font-bold">{det.nama_barang}</div>
                                <div className="font-mono text-[10px] text-slate-400 mt-0.5">{det.kode_barang}</div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="font-mono bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[10px] font-bold text-slate-700">
                                  BCH-{String(det.batch_barang_id).padStart(4, '0')}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center font-mono text-slate-500">
                                {det.tanggal_masuk}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-medium text-slate-600">
                                {formatIDR(det.harga_beli || 0)}
                              </td>
                              <td className="py-3 px-4 text-center font-mono font-bold text-blue-600 text-sm">
                                {det.qty_diambil} pcs
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                                {formatIDR(subtotal)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Informative alert explaining FIFO behavior */}
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex gap-3 leading-relaxed">
                <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-800">
                  <strong>Bagaimana alokasi ini terjadi?</strong><br />
                  Sistem inventaris FIFO otomatis mencari batch masuk tertua yang bernilai stok sisa sebelum memproses transaksi. Item yang pertama kali masuk (Batch paling lama berdasarkan tanggal masuk) akan terlebih dahulu dikeluarkan dari gudang.
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button
                id="btn-close-tx-detail-footer"
                onClick={closeDetailModal}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition"
              >
                Tutup Monitor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH DATA EXPORT BARANG KELUAR */}
      {isAddOpen && (
        <div id="modal-add-tx" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Buat Transaksi Keluar Baru</h3>
              <button 
                id="btn-close-add-tx"
                onClick={() => setIsAddOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-50 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="flex-1 overflow-y-auto flex flex-col justify-between">
              <div className="p-5 space-y-4 text-sm text-slate-700 font-sans">
                {errorMsg && (
                  <div id="tx-add-error" className="bg-red-50 p-3 rounded-xl border border-red-100 flex gap-2 text-xs text-red-600 font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {validation.hasErrors && (
                  <div id="tx-validation-alert" className="bg-rose-50 p-3 rounded-xl border border-rose-100 flex gap-2 text-xs text-rose-600 font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{validation.message}</span>
                  </div>
                )}

                {successMsg && (
                  <div id="tx-add-success" className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 flex gap-2 text-xs text-emerald-600 font-medium">
                    <Check className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="tx_tanggal_keluar">
                      Tanggal & Waktu Pengeluaran *
                    </label>
                    <input
                      id="tx_tanggal_keluar"
                      type="datetime-local"
                      required
                      value={tanggalKeluar}
                      onChange={(e) => setTanggalKeluar(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="tx_keterangan">
                      Keterangan / Tujuan Pengeluaran
                    </label>
                    <input
                      id="tx_keterangan"
                      type="text"
                      placeholder="e.g. Pengiriman ke Cabang Malang, Penjualan"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition"
                    />
                  </div>
                </div>

                {/* Dynamic Line Items Section */}
                <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wide">
                      <ListPlus className="h-4 w-4 text-blue-500" /> Daftar Barang Keluar
                    </span>
                    <button
                      id="btn-add-line-item"
                      type="button"
                      onClick={addLineItem}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Plus className="h-4 w-4" /> Baris Baru
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[25vh] overflow-y-auto pr-1">
                    {items.map((item, index) => {
                      const selectedProdObj = products.find(p => p.id === Number(item.barang_id));
                      const totalStockAvail = selectedProdObj ? (selectedProdObj.total_stok || 0) : 0;
                      const hasExceeded = selectedProdObj && Number(item.qty) > totalStockAvail;

                      return (
                        <div key={index} className="flex gap-3 items-end bg-white border border-slate-100 p-3 rounded-xl shadow-sm relative">
                          <div className="flex-1">
                            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                              Pilih Produk *
                            </label>
                            <select
                              required
                              value={item.barang_id}
                              onChange={(e) => updateLineItem(index, 'barang_id', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 text-slate-700 font-sans transition bg-white"
                            >
                              <option value="">-- Pilih Barang --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id} disabled={(p.total_stok || 0) <= 0}>
                                  {p.nama_barang} ({p.kode_barang} - stok: {p.total_stok || 0})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="w-24 sm:w-32 shrink-0">
                            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                              Kuantitas Keluar *
                            </label>
                            <input
                              type="number"
                              required
                              min={1}
                              value={item.qty}
                              onChange={(e) => updateLineItem(index, 'qty', e.target.value)}
                              className={`w-full px-2.5 py-1.5 border text-xs rounded-lg focus:outline-none font-mono text-slate-800 transition ${
                                hasExceeded ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500 bg-rose-50/50' : 'border-slate-200 focus:ring-blue-500/10 focus:border-blue-500'
                              }`}
                            />
                          </div>

                          {selectedProdObj && (
                            <div className="absolute right-14 top-1 mb-1 text-[10px] text-slate-400 font-sans">
                              Sisa Stok: <span className={`font-semibold ${hasExceeded ? 'text-rose-500' : 'text-slate-600'}`}>{totalStockAvail} pcs</span>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={items.length === 1}
                            onClick={() => removeLineItem(index)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-20 rounded-lg transition"
                            title="Hapus baris"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* FIFO Reminder note */}
                <div id="fifo-reminder-card" className="bg-blue-50 border border-blue-100 p-3.5 rounded-2xl text-[11px] text-blue-800 leading-relaxed">
                  <strong>Catatan FIFO Otomatis:</strong> Setelah Anda menekan tombol "Luncurkan Transaksi", mesin backend kami akan secara berantai memotong sisa stok dari batch masuk tertua milik masing-masing produk hingga kuantitas yang diminta terakomodasi sepenuhnya.
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex gap-3 justify-end bg-slate-50">
                <button
                  id="btn-cancel-add-tx"
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-sm font-semibold rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  id="btn-confirm-add-tx"
                  type="submit"
                  disabled={submitLoading || validation.hasErrors}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow transition disabled:opacity-50"
                >
                  {submitLoading ? 'Mengeksekusi...' : 'Luncurkan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
