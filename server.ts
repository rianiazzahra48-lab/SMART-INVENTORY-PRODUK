import express from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createServer as createViteServer } from 'vite';
import { initDB, db } from './src/db';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'smart-inventory-fifo-token-xyz-12345';

app.use(express.json());

// Initialize database
try {
  initDB();
  console.log('Database initialized successfully.');
} catch (err) {
  console.error('Failed to initialize database:', err);
}

// Global error handler utility
const handleRouteError = (res: express.Response, err: any, customMsg: string) => {
  console.error(`${customMsg}:`, err);
  res.status(500).json({ error: err.message || customMsg });
};

// Middleware: Authenticate JWT Token
const authenticateToken = (req: any, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ error: 'Akses ditolak. Token tidak ditemukan.' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Sesi berakhir atau token tidak valid.' });
    }
    req.user = user;
    next();
  });
};

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

// Register
app.post('/api/auth/register', (req, res) => {
  try {
    const { username, password, nama_lengkap } = req.body;
    if (!username || !password || !nama_lengkap) {
      return res.status(400).json({ error: 'Semua bidang input harus diisi.' });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
      return res.status(400).json({ error: 'Username sudah terdaftar.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare(`
      INSERT INTO users (username, password, nama_lengkap)
      VALUES (?, ?, ?)
    `).run(username, hashedPassword, nama_lengkap);

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil. Silakan login.',
      userId: result.lastInsertRowid
    });
  } catch (err) {
    handleRouteError(res, err, 'Registrasi gagal');
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username dan password harus diisi.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (!user) {
      return res.status(400).json({ error: 'Username atau password salah.' });
    }

    const valids = bcrypt.compareSync(password, user.password);
    if (!valids) {
      return res.status(400).json({ error: 'Username atau password salah.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, username: user.username, nama_lengkap: user.nama_lengkap },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login berhasil.',
      token,
      user: {
        id: user.id,
        username: user.username,
        nama_lengkap: user.nama_lengkap
      }
    });
  } catch (err) {
    handleRouteError(res, err, 'Login gagal');
  }
});

// Current user profile
app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  res.json({ success: true, user: req.user });
});

// Fetch all registered administrative users
app.get('/api/users', authenticateToken, (req: any, res) => {
  try {
    const users = db.prepare('SELECT id, username, nama_lengkap, created_at FROM users').all();
    res.json({ success: true, data: users });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil data user');
  }
});


// ==========================================
// CRUD: BARANG (PRODUCTS)
// ==========================================

// Get list of all products with accumulated total stock
app.get('/api/barang', authenticateToken, (req, res) => {
  try {
    const products = db.prepare(`
      SELECT b.*, COALESCE(SUM(bt.stok_sekarang), 0) as total_stok
      FROM barang b
      LEFT JOIN batch_barang bt ON b.id = bt.barang_id
      GROUP BY b.id
      ORDER BY b.nama_barang ASC
    `).all();
    res.json({ success: true, data: products });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil data barang');
  }
});

// Add a product
app.post('/api/barang', authenticateToken, (req, res) => {
  try {
    const { kode_barang, nama_barang, kategori, min_stok } = req.body;
    if (!kode_barang || !nama_barang || !kategori || min_stok === undefined) {
      return res.status(400).json({ error: 'Semua kolom data barang wajib diisi.' });
    }

    // Check if unique constraint violated
    const existing = db.prepare('SELECT id FROM barang WHERE kode_barang = ?').get(kode_barang);
    if (existing) {
      return res.status(400).json({ error: `Kode barang "${kode_barang}" sudah digunakan.` });
    }

    const result = db.prepare(`
      INSERT INTO barang (kode_barang, nama_barang, kategori, min_stok)
      VALUES (?, ?, ?, ?)
    `).run(kode_barang.toUpperCase(), nama_barang, kategori, Number(min_stok));

    res.status(201).json({
      success: true,
      message: 'Barang berhasil ditambahkan.',
      data: { id: result.lastInsertRowid, kode_barang, nama_barang, kategori, min_stok }
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal menambahkan barang');
  }
});

// Update a product
app.put('/api/barang/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { kode_barang, nama_barang, kategori, min_stok } = req.body;
    if (!kode_barang || !nama_barang || !kategori || min_stok === undefined) {
      return res.status(400).json({ error: 'Semua kolom data barang wajib diisi.' });
    }

    // Check code unique, excluding self
    const existing = db.prepare('SELECT id FROM barang WHERE kode_barang = ? AND id != ?').get(kode_barang, id);
    if (existing) {
      return res.status(400).json({ error: `Kode barang "${kode_barang}" sudah digunakan oleh barang lain.` });
    }

    const result = db.prepare(`
      UPDATE barang
      SET kode_barang = ?, nama_barang = ?, kategori = ?, min_stok = ?
      WHERE id = ?
    `).run(kode_barang.toUpperCase(), nama_barang, kategori, Number(min_stok), id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Barang tidak ditemukan.' });
    }

    res.json({ success: true, message: 'Barang berhasil diubah.' });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengubah barang');
  }
});

// Delete a product (Cascade deletes its batches and details automatically due to FK CASCADE)
app.delete('/api/barang/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('DELETE FROM barang WHERE id = ?').run(id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Barang tidak ditemukan.' });
    }

    res.json({ success: true, message: 'Barang beserta seluruh data batch berhasil dihapus.' });
  } catch (err) {
    handleRouteError(res, err, 'Gagal menghapus barang');
  }
});


// ==========================================
// CRUD: BATCH BARANG - BARANG MASUK (STOCK BATCHES)
// ==========================================

// Get list of batches
app.get('/api/batches', authenticateToken, (req, res) => {
  try {
    const batches = db.prepare(`
      SELECT bt.*, b.nama_barang, b.kode_barang, b.kategori,
             (bt.stok_awal = bt.stok_sekarang) as is_editable
      FROM batch_barang bt
      JOIN barang b ON bt.barang_id = b.id
      ORDER BY bt.tanggal_masuk DESC, bt.id DESC
    `).all();
    res.json({ success: true, data: batches });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil data batch barang');
  }
});

// Add a stock batch (Barang Masuk)
app.post('/api/batches', authenticateToken, (req, res) => {
  try {
    const { barang_id, tanggal_masuk, harga_beli, stok_awal, tanggal_kadaluarsa } = req.body;
    if (!barang_id || !tanggal_masuk || harga_beli === undefined || stok_awal === undefined) {
      return res.status(400).json({ error: 'Menambahkan batch memerlukan ID barang, tanggal masuk, harga beli, dan stok awal.' });
    }

    if (Number(stok_awal) <= 0) {
      return res.status(400).json({ error: 'Stok awal harus lebih dari 0.' });
    }

    // Verify product exists
    const productExists = db.prepare('SELECT id FROM barang WHERE id = ?').get(barang_id);
    if (!productExists) {
      return res.status(404).json({ error: 'Barang tidak ditemukan.' });
    }

    const result = db.prepare(`
      INSERT INTO batch_barang (barang_id, tanggal_masuk, harga_beli, stok_awal, stok_sekarang, tanggal_kadaluarsa)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(barang_id, tanggal_masuk, Number(harga_beli), Number(stok_awal), Number(stok_awal), tanggal_kadaluarsa || null);

    res.status(201).json({
      success: true,
      message: 'Batch stok baru berhasil dicatat.',
      id: result.lastInsertRowid
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mencatat batch stok');
  }
});

// Edit stock batch with safe CRUD override
app.put('/api/batches/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { tanggal_masuk, harga_beli, stok_awal, tanggal_kadaluarsa } = req.body;
    
    // Check if batch exists
    const batch = db.prepare('SELECT * FROM batch_barang WHERE id = ?').get(id) as any;
    if (!batch) {
      return res.status(404).json({ error: 'Batch barang tidak ditemukan.' });
    }

    // Measure actual usage
    const qty_terpakai = Math.max(0, batch.stok_awal - batch.stok_sekarang);
    const new_stok_awal = Number(stok_awal);

    if (new_stok_awal < qty_terpakai) {
      return res.status(400).json({ 
        error: `Stok awal baru (${new_stok_awal} Pcs) tidak boleh lebih kecil dari jumlah stok yang sudah terpakai (${qty_terpakai} Pcs) di transaksi keluar.` 
      });
    }

    const new_stok_sekarang = new_stok_awal - qty_terpakai;

    db.prepare(`
      UPDATE batch_barang
      SET tanggal_masuk = ?, harga_beli = ?, stok_awal = ?, stok_sekarang = ?, tanggal_kadaluarsa = ?
      WHERE id = ?
    `).run(tanggal_masuk, Number(harga_beli), new_stok_awal, new_stok_sekarang, tanggal_kadaluarsa || null, id);

    // Get product info for logging
    const rProd = db.prepare('SELECT nama_barang FROM barang WHERE id = ?').get(batch.barang_id) as any;
    const pName = rProd ? rProd.nama_barang : `Barang ID ${batch.barang_id}`;

    // Activity log entry
    const userNama = (req as any).user?.nama_lengkap || 'Admin Gudang';
    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail)
      VALUES (?, ?, ?)
    `).run(userNama, 'Ubah Batch', `Mengubah batch #${id} (${pName}). Stok awal disesuaikan dari ${batch.stok_awal} menjadi ${new_stok_awal} Pcs.`);

    res.json({ 
      success: true, 
      message: 'Batch stok berhasil didefinisikan ulang.',
      stok_sekarang: new_stok_sekarang 
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengedit batch barang');
  }
});

// Delete stock batch with cascade recalculation or rollback re-routing
app.delete('/api/batches/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    
    // Check constraints
    const batch = db.prepare('SELECT * FROM batch_barang WHERE id = ?').get(id) as any;
    if (!batch) {
      return res.status(404).json({ error: 'Batch barang tidak ditemukan.' });
    }

    // Execute safe delete with re-routing inside database transaction
    const executeCascadeDelete = db.transaction(() => {
      // Find all affected details
      const affectedDetails = db.prepare('SELECT * FROM detail_transaksi_keluar WHERE batch_barang_id = ?').all(id) as any[];
      
      const cancelledTxIds: number[] = [];
      const reroutedTxIds: number[] = [];

      for (const d of affectedDetails) {
        let remainingToAllocate = d.qty_diambil;
        const txId = d.transaksi_keluar_id;

        // Query alternative active batches (FEFO + FIFO)
        const alternatives = db.prepare(`
          SELECT id, stok_sekarang, tanggal_masuk, tanggal_kadaluarsa
          FROM batch_barang
          WHERE barang_id = ? AND stok_sekarang > 0 AND id != ?
          ORDER BY 
            CASE WHEN tanggal_kadaluarsa IS NOT NULL THEN 0 ELSE 1 END ASC,
            tanggal_kadaluarsa ASC,
            tanggal_masuk ASC,
            id ASC
        `).all(batch.barang_id, id) as any[];

        // Calculate total available alternative stock
        const totalAltStock = alternatives.reduce((sum, alt) => sum + alt.stok_sekarang, 0);

        if (totalAltStock >= remainingToAllocate) {
          // Re-route is fully possible!
          for (const alt of alternatives) {
            if (remainingToAllocate <= 0) break;

            const taken = Math.min(alt.stok_sekarang, remainingToAllocate);
            
            // Deduct alternative stock
            db.prepare('UPDATE batch_barang SET stok_sekarang = stok_sekarang - ? WHERE id = ?').run(taken, alt.id);

            // Insert or update transaction detail
            const existingAltDetail = db.prepare(`
              SELECT id, qty_diambil 
              FROM detail_transaksi_keluar 
              WHERE transaksi_keluar_id = ? AND batch_barang_id = ?
            `).get(txId, alt.id) as any;

            if (existingAltDetail) {
              db.prepare('UPDATE detail_transaksi_keluar SET qty_diambil = qty_diambil + ? WHERE id = ?').run(taken, existingAltDetail.id);
            } else {
              db.prepare(`
                INSERT INTO detail_transaksi_keluar (transaksi_keluar_id, batch_barang_id, qty_diambil)
                VALUES (?, ?, ?)
              `).run(txId, alt.id, taken);
            }

            remainingToAllocate -= taken;
          }

          // Delete the original detail record
          db.prepare('DELETE FROM detail_transaksi_keluar WHERE id = ?').run(d.id);
          reroutedTxIds.push(txId);
        } else {
          // Alternative stock insufficient! We must cancel this transaction
          // 1. Replenish stocks of all other items in this cancelled transaction
          const otherDetails = db.prepare(`
            SELECT id, batch_barang_id, qty_diambil 
            FROM detail_transaksi_keluar 
            WHERE transaksi_keluar_id = ? AND batch_barang_id != ?
          `).all(txId, id) as any[];

          for (const oDet of otherDetails) {
            db.prepare('UPDATE batch_barang SET stok_sekarang = stok_sekarang + ? WHERE id = ?').run(oDet.qty_diambil, oDet.batch_barang_id);
          }

          // 2. Cascade delete parent transaction (deletes all remaining detail rows containing d.id automatically)
          db.prepare('DELETE FROM transaksi_keluar WHERE id = ?').run(txId);
          cancelledTxIds.push(txId);
        }
      }

      // Finally, delete the batch itself
      db.prepare('DELETE FROM batch_barang WHERE id = ?').run(id);

      return { cancelledTxIds, reroutedTxIds };
    });

    const result = executeCascadeDelete();

    // Get product info for logging
    const rProd = db.prepare('SELECT nama_barang FROM barang WHERE id = ?').get(batch.barang_id) as any;
    const pName = rProd ? rProd.nama_barang : `Barang ID ${batch.barang_id}`;

    // Log the transaction deletion
    const userNama = (req as any).user?.nama_lengkap || 'Admin Gudang';
    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail)
      VALUES (?, ?, ?)
    `).run(userNama, 'Hapus Batch', `Menghapus batch #${id} (${pName}). Detail: ${result.reroutedTxIds.length} transaksi dialihkan, ${result.cancelledTxIds.length} transaksi dibatalkan.`);

    let customMsg = `Batch #${id} (${pName}) berhasil dihapus.`;
    if (result.reroutedTxIds.length > 0) {
      customMsg += ` ${result.reroutedTxIds.length} transaksi pengeluaran dialihkan otomatis (re-route) dengan aman.`;
    }
    if (result.cancelledTxIds.length > 0) {
      customMsg += ` PERINGATAN: ${result.cancelledTxIds.length} transaksi (TX-${result.cancelledTxIds.map(tx => String(tx).padStart(5, '0')).join(', ')}) dibatalkan otomatis karena kehabisan stok pengganti.`;
    }

    res.json({ 
      success: true, 
      message: customMsg,
      reroutedTransactions: result.reroutedTxIds,
      cancelledTransactions: result.cancelledTxIds
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal menghapus batch barang');
  }
});


// ==========================================
// CRUD & FIFO ENGINE: TRANSAKSI KELUAR
// ==========================================

// Get list of all outgoing transactions
app.get('/api/transactions', authenticateToken, (req, res) => {
  try {
    const transactions = db.prepare(`
      SELECT * FROM transaksi_keluar
      ORDER BY tanggal_keluar DESC, id DESC
    `).all();
    res.json({ success: true, data: transactions });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil riwayat transaksi');
  }
});

// Create Outgoing Transaction with automated FIFO stock allocation
app.post('/api/transactions', authenticateToken, (req, res) => {
  // items format: [{ barang_id: number, qty: number }]
  const { tanggal_keluar, keterangan, items } = req.body;
  
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Item transaksi tidak boleh kosong.' });
  }

  try {
    // Process everything inside an atomic SQL transaction
    const runFifoTransaction = db.transaction(() => {
      let total_item = 0;

      // 1. Validation phase (verify quantities exist)
      for (const item of items) {
        const { barang_id, qty } = item;
        const targetQty = Number(qty);

        if (!barang_id || targetQty <= 0) {
          throw new Error('ID barang tidak valid atau jumlah kuantitas harus diatas 0.');
        }

        // Aggregate current stocks
        const productVal = db.prepare(`
          SELECT b.nama_barang, COALESCE(SUM(bt.stok_sekarang), 0) as total_stok
          FROM barang b
          LEFT JOIN batch_barang bt ON b.id = bt.barang_id
          WHERE b.id = ?
          GROUP BY b.id
        `).get(barang_id) as { nama_barang: string; total_stok: number };

        if (!productVal) {
          throw new Error(`Barang dengan ID "${barang_id}" tidak terdaftar.`);
        }

        if (productVal.total_stok < targetQty) {
          throw new Error(`Stok "${productVal.nama_barang}" tidak cukup. Tersedia: ${productVal.total_stok} pcs, diminta: ${targetQty} pcs.`);
        }

        total_item += targetQty;
      }

      // 2. Action phase: Insert master transaction record
      const dateVal = tanggal_keluar || new Date().toISOString();
      const insertHeader = db.prepare(`
        INSERT INTO transaksi_keluar (tanggal_keluar, total_item, keterangan)
        VALUES (?, ?, ?)
      `).run(dateVal, total_item, keterangan || '');
      
      const tk_id = insertHeader.lastInsertRowid;

      // 3. FEFO + FIFO implementation: reduce stock from active batches
      for (const item of items) {
        const { barang_id, qty } = item;
        let qtyToDeduct = Number(qty);

        // FEFO + FIFO Combined Ordering:
        // Prioritas Pertama: Ada Tanggal Kadaluarsa (paling dekat habis)
        // Prioritas Kedua: Tanpa Kadaluarsa / Tanggal Kadaluarsa Persis Sama (tanggal masuk tertua / FIFO)
        const batches = db.prepare(`
          SELECT id, stok_sekarang, tanggal_masuk, tanggal_kadaluarsa
          FROM batch_barang
          WHERE barang_id = ? AND stok_sekarang > 0
          ORDER BY 
            CASE WHEN tanggal_kadaluarsa IS NOT NULL THEN 0 ELSE 1 END ASC,
            tanggal_kadaluarsa ASC,
            tanggal_masuk ASC,
            id ASC
        `).all(barang_id) as { id: number; stok_sekarang: number; tanggal_masuk: string; tanggal_kadaluarsa: string | null }[];

        for (const batch of batches) {
          if (qtyToDeduct <= 0) break;

          if (batch.stok_sekarang >= qtyToDeduct) {
            // Batch fully absorbs the remaining qty
            const newStok = batch.stok_sekarang - qtyToDeduct;
            db.prepare('UPDATE batch_barang SET stok_sekarang = ? WHERE id = ?').run(newStok, batch.id);

            db.prepare(`
               INSERT INTO detail_transaksi_keluar (transaksi_keluar_id, batch_barang_id, qty_diambil)
               VALUES (?, ?, ?)
            `).run(tk_id, batch.id, qtyToDeduct);

            qtyToDeduct = 0;
          } else {
            // Batch partially absorbs, emptied out completely
            const taken = batch.stok_sekarang;
            qtyToDeduct -= taken;
            
            db.prepare('UPDATE batch_barang SET stok_sekarang = 0 WHERE id = ?').run(batch.id);

            db.prepare(`
               INSERT INTO detail_transaksi_keluar (transaksi_keluar_id, batch_barang_id, qty_diambil)
               VALUES (?, ?, ?)
            `).run(tk_id, batch.id, taken);
          }
        }

        if (qtyToDeduct > 0) {
          throw new Error('Sistem FEFO/FIFO bermasalah: Pengurangan stok gagal di luar batas.');
        }
      }

      return tk_id;
    });

    const transactionId = runFifoTransaction() as number;
    const tx = db.prepare('SELECT total_item FROM transaksi_keluar WHERE id = ?').get(transactionId) as any;
    const total_item_val = tx ? tx.total_item : 0;

    // Record activity log
    const userNama = (req as any).user?.nama_lengkap || 'Admin Gudang';
    db.prepare(`
      INSERT INTO activity_logs (admin_nama, aksi, detail)
      VALUES (?, ?, ?)
    `).run(userNama, 'Transaksi Keluar', `Mencatat transaksi pengeluaran barang TX-${String(transactionId).padStart(5, '0')} (Total: ${total_item_val} Pcs).`);

    res.json({
      success: true,
      message: 'Transaksi pengeluaran berhasil dicatat. Stok otomatis terpotong secara FEFO + FIFO.',
      transactionId
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Pencatatan transaksi FEFO/FIFO gagal.' });
  }
});

// Get individual transaction details with batch traceability info
app.get('/api/transactions/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    
    const transaction = db.prepare('SELECT * FROM transaksi_keluar WHERE id = ?').get(id) as any;
    if (!transaction) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    }

    const details = db.prepare(`
      SELECT dtk.*, b.nama_barang, b.kode_barang, bt.harga_beli, bt.tanggal_masuk, bt.tanggal_kadaluarsa
      FROM detail_transaksi_keluar dtk
      JOIN batch_barang bt ON dtk.batch_barang_id = bt.id
      JOIN barang b ON bt.barang_id = b.id
      WHERE dtk.transaksi_keluar_id = ?
    `).all(id);

    res.json({
      success: true,
      data: {
        ...transaction,
        details
      }
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil rincian transaksi');
  }
});


// ==========================================
// REPORT & DASHBOARD METRICS API
// ==========================================

app.get('/api/dashboard-stats', authenticateToken, (req, res) => {
  try {
    // 1. Total Jenis Barang
    const countBarang = db.prepare('SELECT COUNT(*) as count FROM barang').get() as { count: number };
    
    // 2. Total Keseluruhan Stok di Gudang
    const sumStok = db.prepare('SELECT COALESCE(SUM(stok_sekarang), 0) as total FROM batch_barang').get() as { total: number };
    
    // 3. Jumlah Batch Aktif (stok_sekarang > 0)
    const countBatchAktif = db.prepare('SELECT COUNT(*) as count FROM batch_barang WHERE stok_sekarang > 0').get() as { count: number };

    // 4. Total Aset Gudang (Rp)
    const assetVal = db.prepare('SELECT SUM(stok_sekarang * harga_beli) as value FROM batch_barang').get() as { value: number | null };
    const totalAsetGudang = assetVal?.value || 0;

    // 5. Rasio Perputaran Barang (Turnover Ratio)
    const totalOut = db.prepare('SELECT COALESCE(SUM(qty_diambil), 0) as total FROM detail_transaksi_keluar').get() as { total: number };
    const totalActiveStock = db.prepare('SELECT COALESCE(SUM(stok_sekarang), 0) as total FROM batch_barang').get() as { total: number };
    const totalStokPlusOut = totalActiveStock.total + totalOut.total;
    const rasioPerputaran = totalStokPlusOut > 0 ? Number(((totalOut.total / totalStokPlusOut) * 100).toFixed(1)) : 0;

    // 6. Peringatan Produk Hampir Kadaluarsa < 30 Hari
    const expSoonVal = db.prepare("SELECT COUNT(*) as count FROM batch_barang WHERE stok_sekarang > 0 AND tanggal_kadaluarsa IS NOT NULL AND (julianday(tanggal_kadaluarsa) - julianday('now')) <= 30").get() as { count: number };
    const totalHampirKadaluarsa = expSoonVal?.count || 0;

    // 7. Stok Health Status Tracker Categories
    const stockHealth = db.prepare(`
      SELECT 
        SUM(CASE WHEN total_stok >= min_stok AND total_stok > 0 THEN 1 ELSE 0 END) as aman,
        SUM(CASE WHEN total_stok < min_stok AND total_stok > 0 THEN 1 ELSE 0 END) as kritis,
        SUM(CASE WHEN total_stok = 0 THEN 1 ELSE 0 END) as mati
      FROM (
        SELECT b.id, b.min_stok, COALESCE(SUM(bt.stok_sekarang), 0) as total_stok
        FROM barang b
        LEFT JOIN batch_barang bt ON b.id = bt.barang_id
        GROUP BY b.id
      )
    `).get() as { aman: number | null; kritis: number | null; mati: number | null };

    // 8. Alert Restock: barang where sum(stok_sekarang) < min_stok
    const alertRestock = db.prepare(`
      SELECT b.id, b.kode_barang, b.nama_barang, b.kategori, b.min_stok,
             COALESCE(SUM(bt.stok_sekarang), 0) as total_stok
      FROM barang b
      LEFT JOIN batch_barang bt ON b.id = bt.barang_id
      GROUP BY b.id
      HAVING total_stok < b.min_stok
      ORDER BY total_stok ASC
    `).all() as any[];

    // 9. Batch Terancam Kadaluarsa / Atas Urutan FIFO Tertua (active batches)
    const batchKadaluarsa = db.prepare(`
      SELECT bt.id, b.kode_barang, b.nama_barang, bt.tanggal_masuk, bt.stok_sekarang, bt.tanggal_kadaluarsa,
             CASE 
               WHEN bt.tanggal_kadaluarsa IS NOT NULL THEN (julianday(bt.tanggal_kadaluarsa) - julianday('now'))
               ELSE 9999
             END as days_to_expire
      FROM batch_barang bt
      JOIN barang b ON bt.barang_id = b.id
      WHERE bt.stok_sekarang > 0
      ORDER BY 
        CASE WHEN bt.tanggal_kadaluarsa IS NOT NULL THEN 0 ELSE 1 END ASC,
        bt.tanggal_kadaluarsa ASC,
        bt.tanggal_masuk ASC
      LIMIT 10
    `).all() as any[];

    // Clean up days_to_expire values (round them)
    batchKadaluarsa.forEach(b => {
      if (b.tanggal_kadaluarsa) {
        b.days_to_expire = Math.ceil(b.days_to_expire);
      } else {
        delete b.days_to_expire;
      }
    });

    // 10. Recent transactions (last 5)
    const recentTransactions = db.prepare(`
      SELECT id, tanggal_keluar, total_item, keterangan
      FROM transaksi_keluar
      ORDER BY tanggal_keluar DESC, id DESC
      LIMIT 5
    `).all();

    // 11. Recent Activity Logs (last 8)
    const recentLogs = db.prepare(`
      SELECT id, admin_nama, aksi, detail, tanggal
      FROM activity_logs
      ORDER BY tanggal DESC, id DESC
      LIMIT 8
    `).all();

    res.json({
      success: true,
      data: {
        totalJenisBarang: countBarang.count,
        totalStokBarang: sumStok.total,
        totalButuhRestock: alertRestock.length,
        totalBatchAktif: countBatchAktif.count,
        totalAsetGudang,
        rasioPerputaran,
        totalHampirKadaluarsa,
        stockHealth: {
          safe: stockHealth.aman || 0,
          critical: stockHealth.kritis || 0,
          dead: stockHealth.mati || 0
        },
        alertRestock,
        batchKadaluarsa,
        recentTransactions,
        recentLogs
      }
    });
  } catch (err) {
    handleRouteError(res, err, 'Gagal mengambil stats dashboard');
  }
});


// ==========================================
// VITE INTEGRATION AND SERVER BOOTSTRAP
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
