export interface User {
  id: number;
  username: string;
  nama_lengkap: string;
  created_at: string;
}

export interface Product {
  id: number;
  kode_barang: string;
  nama_barang: string;
  kategori: string;
  min_stok: number;
  total_stok?: number; // Calculated dynamically
}

export interface StockBatch {
  id: number;
  barang_id: number;
  nama_barang?: string; // Coupled in joins
  kode_barang?: string; // Coupled in joins
  kategori?: string; // Coupled in joins
  tanggal_masuk: string;
  harga_beli: number;
  stok_awal: number;
  stok_sekarang: number;
  tanggal_kadaluarsa?: string;
  is_editable?: boolean; // True if no stock has been taken yet
}

export interface Transaction {
  id: number;
  tanggal_keluar: string;
  total_item: number;
  keterangan: string;
  details?: TransactionDetail[];
}

export interface TransactionDetail {
  id: number;
  transaksi_keluar_id: number;
  batch_barang_id: number;
  qty_diambil: number;
  kode_barang?: string;
  nama_barang?: string;
  harga_beli?: number;
  tanggal_masuk?: string;
}

export interface DashboardStats {
  totalJenisBarang: number;
  totalStokBarang: number;
  totalButuhRestock: number;
  totalBatchAktif: number;
  totalAsetGudang: number;
  rasioPerputaran: number;
  totalHampirKadaluarsa: number;
  stockHealth: {
    safe: number;
    critical: number;
    dead: number;
  };
  alertRestock: {
    id: number;
    kode_barang: string;
    nama_barang: string;
    kategori: string;
    min_stok: number;
    total_stok: number;
  }[];
  batchKadaluarsa: {
    id: number;
    kode_barang: string;
    nama_barang: string;
    tanggal_masuk: string;
    stok_sekarang: number;
    tanggal_kadaluarsa?: string;
    days_to_expire?: number;
  }[];
  recentTransactions: {
    id: number;
    tanggal_keluar: string;
    total_item: number;
    keterangan: string;
  }[];
  recentLogs: {
    id: number;
    admin_nama: string;
    aksi: string;
    detail: string;
    tanggal: string;
  }[];
}
