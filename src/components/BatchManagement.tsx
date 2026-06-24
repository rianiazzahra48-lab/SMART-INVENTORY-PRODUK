import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  X, 
  Check, 
  AlertCircle, 
  Boxes, 
  Calendar,
  Lock,
  MessageSquareOff
} from 'lucide-react';
import { StockBatch, Product } from '../types';

interface BatchManagementProps {
  batches: StockBatch[];
  products: Product[];
  loading: boolean;
  onRefresh: () => void;
  token: string;
  preSelectedProductId?: number | null;
  clearPreSelectedProduct?: () => void;
}

export default function BatchManagement({ 
  batches, 
  products, 
  loading, 
  onRefresh, 
  token,
  preSelectedProductId,
  clearPreSelectedProduct
}: BatchManagementProps) {
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  const [selectedBatch, setSelectedBatch] = useState<StockBatch | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form fields
  const [barangId, setBarangId] = useState('');
  const [tanggalMasuk, setTanggalMasuk] = useState('');
  const [hargaBeli, setHargaBeli] = useState('');
  const [stokAwal, setStokAwal] = useState('');
  const [tanggalKadaluarsa, setTanggalKadaluarsa] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // Trigger quick add when preSelectedProductId is passed from Restock warning
  useEffect(() => {
    if (preSelectedProductId) {
      openAddModal();
      setBarangId(String(preSelectedProductId));
      if (clearPreSelectedProduct) clearPreSelectedProduct();
    }
  }, [preSelectedProductId]);

  const openAddModal = () => {
    setBarangId('');
    // Set default date to today (Indonesian timezone friendly format YYYY-MM-DD)
    const today = new Date();
    setTanggalMasuk(today.toISOString().split('T')[0]);
    setHargaBeli('');
    setStokAwal('');
    setTanggalKadaluarsa('');
    setErrorMsg('');
    setSuccessMsg('');
    setIsAddOpen(true);
  };

  const openEditModal = (batch: StockBatch) => {
    setSelectedBatch(batch);
    setBarangId(String(batch.barang_id));
    setTanggalMasuk(batch.tanggal_masuk);
    setHargaBeli(String(batch.harga_beli));
    setStokAwal(String(batch.stok_awal));
    setTanggalKadaluarsa(batch.tanggal_kadaluarsa || '');
    setErrorMsg('');
    setSuccessMsg('');
    setIsEditOpen(true);
  };

  const openDeleteModal = (batch: StockBatch) => {
    setSelectedBatch(batch);
    setErrorMsg('');
    setIsDeleteOpen(true);
  };

  // Format Currency
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(num);
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitLoading(true);

    try {
      const res = await fetch('/api/batches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          barang_id: Number(barangId),
          tanggal_masuk: tanggalMasuk,
          harga_beli: Number(hargaBeli),
          stok_awal: Number(stokAwal),
          tanggal_kadaluarsa: tanggalKadaluarsa || null
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan batch produk.');
      }

      setSuccessMsg('Batch baru berhasil ditambahkan ke sistem FIFO!');
      onRefresh();
      setTimeout(() => setIsAddOpen(false), 800);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEditBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitLoading(true);

    try {
      const res = await fetch(`/api/batches/${selectedBatch.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tanggal_masuk: tanggalMasuk,
          harga_beli: Number(hargaBeli),
          stok_awal: Number(stokAwal),
          tanggal_kadaluarsa: tanggalKadaluarsa || null
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal merubah data batch.');
      }

      setSuccessMsg('Batch didefinisikan ulang dengan sukses!');
      onRefresh();
      setTimeout(() => setIsEditOpen(false), 800);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteBatch = async () => {
    if (!selectedBatch) return;
    setErrorMsg('');
    setSubmitLoading(true);

    try {
      const res = await fetch(`/api/batches/${selectedBatch.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus batch.');
      }

      onRefresh();
      setIsDeleteOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  // Filtering Batches based on Search
  const filteredBatches = batches.filter(b => {
    const term = searchTerm.toLowerCase();
    return (
      (b.nama_barang && b.nama_barang.toLowerCase().includes(term)) ||
      (b.kode_barang && b.kode_barang.toLowerCase().includes(term)) ||
      (b.kategori && b.kategori.toLowerCase().includes(term)) ||
      String(b.id).includes(term)
    );
  });

  return (
    <div className="space-y-6 font-sans">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manajemen Stok Masuk (Batch)</h1>
          <p className="text-slate-500 text-sm">Catat penambahan stok baru berdasarkan sistem batch untuk pendistribusian FIFO dan pantau tanggal kadaluarsa.</p>
        </div>
        <button
          id="btn-add-batch"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md cursor-pointer transition transform active:scale-95 shrink-0"
        >
          <Plus className="h-4.5 w-4.5" /> Catat Stok Baru (Batch)
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            id="input-search-batch"
            type="text"
            placeholder="Cari berdasarkan kode, nama barang, kategori, rincian, atau batch ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 text-slate-800 transition"
          />
        </div>
        <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5 shrink-0 select-none">
          <Boxes className="h-4.5 w-4.5 text-blue-500" /> Terkoneksi ke Urutan Alokasi FIFO
        </div>
      </div>

      {/* Main Batches Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div id="batch-table-loader" className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="h-8 w-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-medium text-slate-400">Memuat data batch pergudangan...</span>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div id="batch-table-empty" className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-3">
            <div className="bg-slate-50 text-slate-400 p-4 rounded-full">
              <Boxes className="h-8 w-8" />
            </div>
            <p className="text-sm font-semibold text-slate-600">Tidak ada batch terdaftar</p>
            <p className="text-xs text-slate-400">Silakan tambahkan batch stok masuk atau bersihkan filter pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3 px-6">ID / Batch</th>
                  <th className="py-3 px-6">Nama Barang</th>
                  <th className="py-3 px-6">Tanggal Masuk</th>
                  <th className="py-3 px-6 text-right">Harga Beli / unit</th>
                  <th className="py-3 px-6 text-center">Rasio Stok (Terkini/Awal)</th>
                  <th className="py-3 px-6">Batas Kadaluarsa</th>
                  <th className="py-3 px-6 text-center">Status Konsumsi</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBatches.map((batch) => {
                  const isConsumed = batch.stok_sekarang < batch.stok_awal;
                  const isDepleted = batch.stok_sekarang === 0;

                  return (
                    <tr key={batch.id} className="hover:bg-slate-50/60 transition duration-150">
                      <td className="py-4 px-6 font-mono text-xs text-slate-500">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          BCH-{String(batch.id).padStart(4, '0')}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-800 text-sm">{batch.nama_barang}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono bg-slate-100 px-1 py-0.2 rounded font-medium text-slate-600">{batch.kode_barang}</span>
                          <span>•</span>
                          <span>{batch.kategori}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono text-sm text-slate-600">
                        {batch.tanggal_masuk}
                      </td>
                      <td className="py-4 px-6 text-right font-mono font-medium text-slate-800 text-sm">
                        {formatIDR(batch.harga_beli)}
                      </td>
                      <td className="py-4 px-6 text-center font-mono">
                        <div className="inline-flex flex-col items-center">
                          <span className="font-bold text-slate-800 text-sm">
                            {batch.stok_sekarang} <span className="text-slate-400 font-normal">/ {batch.stok_awal}</span>
                          </span>
                          <span className="text-[10px] text-slate-400">Pcs</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {batch.tanggal_kadaluarsa ? (
                          <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200/60 px-2.5 py-1 rounded-full text-xs font-semibold text-amber-800 font-sans">
                            <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                            <span>{batch.tanggal_kadaluarsa}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-450 italic font-medium">Bebas Kadaluarsa</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-center">
                        {isDepleted ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                            Terpakai Habis
                          </span>
                        ) : isConsumed ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                            Sedang Digunakan (FIFO)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                            Utuh (Siap FIFO)
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-3">
                          {isConsumed && (
                            <span 
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-655 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded cursor-help"
                              title="Terpakai sebagian untuk FIFO. Dapat diubah dengan batas stok awal minimum, atau dihapus dengan pengalihan otomatis."
                            >
                              <Lock className="h-3 w-3" /> Sebagian Terpakai
                            </span>
                          )}
                          <div className="inline-flex gap-2">
                            <button
                              id={`btn-edit-batch-${batch.id}`}
                              onClick={() => openEditModal(batch)}
                              className="p-1.5 px-2.5 hover:bg-slate-100 text-slate-600 hover:text-blue-600 rounded-lg transition cursor-pointer"
                              title="Ubah rincian batch ini"
                            >
                              <span className="flex items-center gap-1 text-xs font-bold">
                                <Edit className="h-3.5 w-3.5" /> Ubah
                              </span>
                            </button>
                            <button
                              id={`btn-delete-batch-${batch.id}`}
                              onClick={() => openDeleteModal(batch)}
                              className="p-1.5 px-2.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                              title="Hapus batch ini"
                            >
                              <span className="flex items-center gap-1 text-xs font-bold">
                                <Trash2 className="h-3.5 w-3.5" /> Hapus
                              </span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: TAMBAH BATCH */}
      {isAddOpen && (
        <div id="modal-add-batch" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800 font-sans">Catat Stok Baru (Batch)</h3>
              <button 
                id="btn-close-batch-add"
                onClick={() => setIsAddOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-50 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddBatch} className="p-5 space-y-4 font-sans">
              {errorMsg && (
                <div id="batch-add-error" className="bg-red-50 p-3 rounded-xl border border-red-100 flex gap-2 text-xs text-red-600 font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div id="batch-add-success" className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 flex gap-2 text-xs text-emerald-600 font-medium">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="batch_barang_id">
                  Pilih Produk / Barang *
                </label>
                <select
                  id="batch_barang_id"
                  required
                  value={barangId}
                  onChange={(e) => setBarangId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition bg-white"
                >
                  <option value="">-- Pilih Barang di Gudang --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama_barang} ({p.kode_barang} - stok: {p.total_stok || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="batch_tanggal_masuk">
                    Tanggal Masuk *
                  </label>
                  <input
                    id="batch_tanggal_masuk"
                    type="date"
                    required
                    value={tanggalMasuk}
                    onChange={(e) => setTanggalMasuk(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="batch_stok_awal">
                    Kuantitas (Stok Awal) *
                  </label>
                  <input
                    id="batch_stok_awal"
                    type="number"
                    required
                    min={1}
                    placeholder="e.g. 50"
                    value={stokAwal}
                    onChange={(e) => setStokAwal(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="batch_harga_beli">
                    Harga Beli per pcs *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-sm text-slate-400 font-medium">Rp</span>
                    <input
                      id="batch_harga_beli"
                      type="number"
                      required
                      min={0}
                      placeholder="e.g. 15000"
                      value={hargaBeli}
                      onChange={(e) => setHargaBeli(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono transition"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="batch_tanggal_kadaluarsa">
                  Tanggal Kadaluarsa <span className="text-slate-400 text-[10px] font-normal">(Opsional)</span>
                </label>
                <input
                  id="batch_tanggal_kadaluarsa"
                  type="date"
                  value={tanggalKadaluarsa}
                  onChange={(e) => setTanggalKadaluarsa(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition"
                />
                <p className="text-[10px] text-slate-400 mt-1">Gunakan ini untuk melacak barang makanan atau obat-obatan sensitif waktu.</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex gap-3 justify-end">
                <button
                  id="btn-cancel-batch-add"
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 hover:bg-slate-50 text-slate-600 text-sm font-semibold rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  id="btn-confirm-batch-add"
                  type="submit"
                  disabled={submitLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {submitLoading ? 'Menyimpan...' : 'Tambahkan Stok'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UBAH BATCH */}
      {isEditOpen && selectedBatch && (
        <div id="modal-edit-batch" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800 font-sans">Ubah Rincian Batch</h3>
              <button 
                id="btn-close-batch-edit"
                onClick={() => setIsEditOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-50 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditBatch} className="p-5 space-y-4 font-sans">
              {errorMsg && (
                <div className="bg-red-50 p-3.5 rounded-xl border border-red-150 text-xs text-red-600 font-medium flex gap-2">
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-150 text-xs text-emerald-600 font-medium flex gap-2">
                  <Check className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
                  <span>{successMsg}</span>
                </div>
              )}

              {(() => {
                const qtyTerpakai = selectedBatch.stok_awal - selectedBatch.stok_sekarang;
                if (qtyTerpakai > 0) {
                  return (
                    <div className="bg-amber-50 text-amber-800 p-3.5 rounded-xl border border-amber-250/70 text-xs leading-relaxed flex gap-2.5">
                      <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-600 animate-pulse" />
                      <div>
                        <span className="font-bold block text-amber-900 mb-0.5">Informasi Konsumsi Batch (FIFO):</span>
                        Batch ini telah terpakai sebagian sebanyak <strong className="font-mono">{qtyTerpakai} Pcs</strong> di transaksi keluar. Anda hanya dapat memperbarui stok awal minimal sebesar <strong className="font-mono">{qtyTerpakai} Pcs</strong>.
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Nama Produk
                </label>
                <input
                  type="text"
                  disabled
                  value={selectedBatch.nama_barang || ''}
                  className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg bg-slate-50 text-slate-500 font-medium cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="edit_batch_tanggal_masuk">
                    Tanggal Masuk *
                  </label>
                  <input
                    id="edit_batch_tanggal_masuk"
                    type="date"
                    required
                    value={tanggalMasuk}
                    onChange={(e) => setTanggalMasuk(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="edit_batch_stok_awal">
                    Kuantitas (Stok Awal) *
                  </label>
                  <input
                    id="edit_batch_stok_awal"
                    type="number"
                    required
                    min={selectedBatch ? Math.max(1, selectedBatch.stok_awal - selectedBatch.stok_sekarang) : 1}
                    placeholder="e.g. 50"
                    value={stokAwal}
                    onChange={(e) => setStokAwal(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="edit_batch_harga_beli">
                  Harga Beli per pcs *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm text-slate-400 font-medium">Rp</span>
                  <input
                    id="edit_batch_harga_beli"
                    type="number"
                    required
                    min={0}
                    placeholder="e.g. 15000"
                    value={hargaBeli}
                    onChange={(e) => setHargaBeli(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" htmlFor="edit_batch_tanggal_kadaluarsa">
                  Tanggal Kadaluarsa <span className="text-slate-400 text-[10px] font-normal">(Opsional)</span>
                </label>
                <input
                  id="edit_batch_tanggal_kadaluarsa"
                  type="date"
                  value={tanggalKadaluarsa}
                  onChange={(e) => setTanggalKadaluarsa(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 transition"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex gap-3 justify-end">
                <button
                  id="btn-cancel-batch-edit"
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 hover:bg-slate-50 text-slate-600 text-sm font-semibold rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  id="btn-confirm-batch-edit"
                  type="submit"
                  disabled={submitLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {submitLoading ? 'Menyimpan...' : 'Perbarui Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: HAPUS BATCH */}
      {isDeleteOpen && selectedBatch && (
        <div id="modal-delete-batch" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-5 border-b border-red-50 flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
              <h3 className="text-base font-bold text-slate-800">Batalkan / Hapus Batch</h3>
            </div>

            <div className="p-5 space-y-4">
              {errorMsg && (
                <div className="bg-red-50 p-3 rounded-xl border border-red-100 text-xs text-red-600 font-medium">
                  {errorMsg}
                </div>
              )}

              <p className="text-sm text-slate-600 leading-relaxed">
                Apakah Anda yakin ingin menghapus Batch <strong className="text-slate-800">#BCH-{String(selectedBatch.id).padStart(4, '0')}</strong> senilai <strong className="text-slate-800">{formatIDR(selectedBatch.harga_beli)} (stok: {selectedBatch.stok_awal} pcs)</strong> milik produk <strong className="text-slate-800">{selectedBatch.nama_barang}</strong>? 
              </p>

              {selectedBatch.stok_sekarang < selectedBatch.stok_awal && (
                <div className="bg-amber-50 text-amber-900 p-3.5 rounded-xl border border-amber-200/50 text-xs leading-relaxed space-y-1.5 font-sans mt-3">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="h-4.5 w-4.5 shrink-0 text-amber-600 animate-pulse" />
                    Informasi Penting: Batch Masih Terpakai
                  </div>
                  <p>
                    Batch ini sudah digunakan sebagian dalam transaksi keluar. Menghapusnya akan memicu sistem untuk <strong>mengalihkan alokasi pengeluaran ke batch lain</strong> secara otomatis, atau <strong>membatalkan</strong> transaksi keluar tersebut jika stok cadangan tidak mencukupi untuk dialihkan.
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex gap-3 justify-end">
                <button
                  id="btn-cancel-batch-delete"
                  onClick={() => setIsDeleteOpen(false)}
                  className="px-4 py-2 hover:bg-slate-50 text-slate-600 text-sm font-semibold rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  id="btn-confirm-batch-delete"
                  onClick={handleDeleteBatch}
                  disabled={submitLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {submitLoading ? 'Menghapus...' : 'Ya, Bersihkan Batch'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
