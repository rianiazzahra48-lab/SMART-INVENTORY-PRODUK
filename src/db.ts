import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

const dbPath = path.resolve('inventory.db');
const db = new Database(dbPath);

// Enable foreign key constraints
db.pragma('foreign_keys = ON');

// Initialize database schema
export function initDB() {
  // 1. Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      nama_lengkap TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 2. Barang (Products) Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS barang (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_barang TEXT UNIQUE NOT NULL,
      nama_barang TEXT NOT NULL,
      kategori TEXT NOT NULL,
      min_stok INTEGER NOT NULL DEFAULT 5
    );
  `);

  // 3. Batch Barang (Stock Batches) Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS batch_barang (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barang_id INTEGER NOT NULL,
      tanggal_masuk DATE NOT NULL,
      harga_beli REAL NOT NULL,
      stok_awal INTEGER NOT NULL,
      stok_sekarang INTEGER NOT NULL,
      tanggal_kadaluarsa DATE,
      FOREIGN KEY (barang_id) REFERENCES barang (id) ON DELETE CASCADE
    );
  `);

  // 4. Transaksi Keluar (Transactions) Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS transaksi_keluar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal_keluar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      total_item INTEGER NOT NULL,
      keterangan TEXT
    );
  `);

  // 5. Detail Transaksi Keluar Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS detail_transaksi_keluar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaksi_keluar_id INTEGER NOT NULL,
      batch_barang_id INTEGER NOT NULL,
      qty_diambil INTEGER NOT NULL,
      FOREIGN KEY (transaksi_keluar_id) REFERENCES transaksi_keluar (id) ON DELETE CASCADE,
      FOREIGN KEY (batch_barang_id) REFERENCES batch_barang (id) ON DELETE CASCADE
    );
  `);

  // 6. Activity Logs Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_nama TEXT NOT NULL,
      aksi TEXT NOT NULL,
      detail TEXT NOT NULL,
      tanggal DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default data if empty
  seedDB();
}

function seedDB() {
  // Check if users table is empty
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const defaultPasswordHash = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (username, password, nama_lengkap)
      VALUES (?, ?, ?)
    `).run('admin', defaultPasswordHash, 'Administrator Gudang');
    console.log('Seeded default admin user (username: admin, password: admin123)');
  }

  // Check if products (barang) table is empty
  const productCount = db.prepare('SELECT COUNT(*) as count FROM barang').get() as { count: number };
  if (productCount.count === 0) {
    // 1. Products
    const stmts = [
      db.prepare(`INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok) VALUES ('BRG-001', 'Laptop ASUS ROG Strix', 'Elektronik', 5)`),
      db.prepare(`INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok) VALUES ('BRG-002', 'Kopi Arabica Gayo 1kg', 'Bahan Makanan', 15)`),
      db.prepare(`INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok) VALUES ('BRG-003', 'Susu UHT Full Cream 1L', 'Bahan Makanan', 25)`),
      db.prepare(`INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok) VALUES ('BRG-004', 'Monitor LG UltraWide 29"', 'Elektronik', 8)`),
      db.prepare(`INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok) VALUES ('BRG-005', 'Kabel HDMI 2 Meter', 'Aksesoris', 10)`)
    ];
    
    // Run insertions inside a transaction
    const runProductsTransaction = db.transaction(() => {
      const results = stmts.map(stmt => stmt.run());
      return results;
    });
    const productResults = runProductsTransaction();

    // 2. Stock Batches
    // Retrieve product IDs to link
    const productsList = db.prepare('SELECT id, kode_barang FROM barang').all() as { id: number, kode_barang: string }[];
    const prodMap = new Map(productsList.map(p => [p.kode_barang, p.id]));

    // We will seed various batches:
    // Some are fully stocked, some partially depleted, some close to expiry to showcase FIFO and expiry alerts.
    // Date formats are standard YYYY-MM-DD
    const today = new Date();
    
    const formatDate = (d: Date) => d.toISOString().split('T')[0];
    
    const date10DaysAgo = formatDate(new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000));
    const date5DaysAgo = formatDate(new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000));
    const dateToday = formatDate(today);
    
    // Expiries
    const expirySoon = formatDate(new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000)); // 4 days from now
    const expiryFar = formatDate(new Date(today.getTime() + 180 * 24 * 60 * 60 * 1000)); // 6 months from now

    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-001')!, date10DaysAgo, 15000000, 5, 3, null); // ASUS ROG: 3 left in old batch

    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-001')!, dateToday, 14800000, 4, 4, null); // ASUS ROG: 4 in new batch (Total: 7, min: 5, status OK)

    // Arabica coffee: total stock 10, min_stok 15 -> TRiggers Alert
    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-002')!, date10DaysAgo, 120000, 20, 10, expiryFar); 

    // Susu UHT: total stock 15, min_stok 25 -> Triggers Alert. Batch 1 expires soon (4 days)
    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-003')!, date10DaysAgo, 15000, 30, 5, expirySoon); // Expiring soon, 5 left

    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-003')!, date5DaysAgo, 15200, 20, 10, expiryFar); // 10 left in batch 2
    
    // Monitor LG: total stock 2, min_stok 8 -> Triggers Alert
    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-004')!, date10DaysAgo, 2100000, 8, 2, null);

    // Kabel HDMI: total stock 15, min_stok 10 -> status OK
    db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(prodMap.get('BRG-005')!, date10DaysAgo, 45000, 15, 15, null);

    // Seed default activity logs
    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail, tanggal)
      VALUES (?, ?, ?, datetime('now', '-15 minutes'))
    `).run('Riani', 'Sistem Diinisialisasi', 'Menyemai database awal dan mengaktifkan monitoring FIFO + FEFO.');

    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail, tanggal)
      VALUES (?, ?, ?, datetime('now', '-5 minutes'))
    `).run('Riani', 'Penyemaian Stok', 'Mencatat batch masuk pertama untuk Laptop ASUS ROG Strix.');

    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail, tanggal)
      VALUES (?, ?, ?, datetime('now', '-2 minutes'))
    `).run('System', 'Algoritma Antrean Keluar', 'Optimalisasi query antrean campuran FEFO + FIFO siap digunakan.');

    console.log('Seeded initial products, stock batches, and activity logs successfully');
  }
}

// Core Database access helper
export { db };
