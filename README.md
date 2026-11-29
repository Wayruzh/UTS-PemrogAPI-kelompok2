# API UTS: Toko Online (Express.js dan PostgreSQL)

REST API untuk dua resource yang berelasi one-to-many: `kategori` (induk) dan `produk` (anak).
Tabel anak memakai **soft delete**, tabel induk memakai **hard delete**.

UTS Pemrograman API 2026-2027
Kelompok: **Kelompok 2**

| No | Nama | NIM |
| --- | --- | --- |
| 1 | ACHMAD FERDINAND | 24104410058 |
| 2 | ALFARIZI BIMA SETYAWAN | 24104410088 |
| 3 | DIMAS AKBAR MAULANA | 24104410059 |
| 4 | DIMAS SURYA WISMOADY | 24104410061 |
| 5 | MUHAMAD FAJAR | 24104410086 |
| 6 | MUHAMMAD PUTRA APRIDIKA | 24104410075 |

## Daftar Isi

1. [Cara Menjalankan Server](#cara-menjalankan-server)
2. [Rancangan Tabel dan Relasi](#rancangan-tabel-dan-relasi)
3. [Format Respons](#format-respons)
4. [Daftar Endpoint dan Contoh Body](#daftar-endpoint-dan-contoh-body)
5. [Keputusan Desain](#keputusan-desain)

## Cara Menjalankan Server

1. Clone repository dan masuk ke foldernya.

   ```bash
   git clone https://github.com/Wayruzh/api-uts.git
   cd api-uts
   ```

2. Install dependency.

   ```bash
   npm install
   ```

3. Buat file `.env` dari contoh, lalu isi `DB_PASSWORD` sesuai PostgreSQL di komputer Anda.

   ```bash
   cp .env.example .env
   ```

   Isi `.env`:

   ```
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=isi_password_anda
   DB_NAME=db_uts
   ```

4. Buat database dan jalankan skema serta data awal.

   ```bash
   psql -U postgres -c "CREATE DATABASE db_uts;"
   psql -U postgres -d db_uts -f sql/schema.sql
   psql -U postgres -d db_uts -f sql/seed.sql
   ```

5. Jalankan server.

   ```bash
   npm start        # mode biasa
   npm run dev      # mode development dengan nodemon
   ```

   Server berjalan di `http://localhost:3000`.

Catatan: `sql/seed.sql` berisi 3 kategori dan 5 produk. Jalankan seed satu kali saja pada database kosong, karena `nama_kategori` dan `kode_produk` bersifat UNIQUE. Untuk mengulang dari awal, hapus dan buat ulang database lalu jalankan kembali `schema.sql` dan `seed.sql`.

## Rancangan Tabel dan Relasi

```mermaid
erDiagram
    kategori ||--o{ produk : "memiliki banyak"
    kategori {
        SERIAL id PK
        VARCHAR50 nama_kategori "NOT NULL, UNIQUE"
        VARCHAR200 deskripsi "boleh kosong"
        TIMESTAMP created_at "NOT NULL, DEFAULT NOW()"
    }
    produk {
        SERIAL id PK
        INTEGER kategori_id FK "NOT NULL"
        VARCHAR20 kode_produk "NOT NULL, UNIQUE"
        VARCHAR100 nama_produk "NOT NULL"
        INTEGER harga "NOT NULL, CHECK harga > 0"
        INTEGER stok "NOT NULL, DEFAULT 0, CHECK stok >= 0"
        TIMESTAMP created_at "NOT NULL, DEFAULT NOW()"
        TIMESTAMP deleted_at "NULL berarti aktif"
    }
```

### Tabel `kategori` (induk)

| Kolom | Tipe dan constraint |
| --- | --- |
| id | SERIAL PRIMARY KEY |
| nama_kategori | VARCHAR(50) NOT NULL UNIQUE |
| deskripsi | VARCHAR(200), boleh kosong |
| created_at | TIMESTAMP NOT NULL DEFAULT NOW() |

### Tabel `produk` (anak)

| Kolom | Tipe dan constraint |
| --- | --- |
| id | SERIAL PRIMARY KEY |
| kategori_id | INTEGER NOT NULL, FOREIGN KEY ke `kategori(id)` |
| kode_produk | VARCHAR(20) NOT NULL UNIQUE |
| nama_produk | VARCHAR(100) NOT NULL |
| harga | INTEGER NOT NULL CHECK (harga > 0) |
| stok | INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0) |
| created_at | TIMESTAMP NOT NULL DEFAULT NOW() |
| deleted_at | TIMESTAMP NULL (NULL berarti aktif) |

### Relasi

Satu `kategori` memiliki banyak `produk` (one-to-many) lewat `produk.kategori_id` yang merujuk ke `kategori.id`. Foreign key dibuat tanpa `ON DELETE CASCADE`, sehingga PostgreSQL menolak penghapusan kategori yang masih dirujuk produk dengan error `23503`.

## Format Respons

**Sukses**

```json
{
  "status": "success",
  "message": "Daftar produk aktif berhasil diambil",
  "count": 5,
  "data": []
}
```

Field `count` hanya ada pada respons daftar. Soft delete dan hard delete yang berhasil mengirim `204` tanpa body.

**Gagal**

```json
{
  "status": "error",
  "message": "Validasi gagal",
  "errors": ["harga harus bilangan bulat > 0", "stok harus bilangan bulat >= 0"]
}
```

Field `errors` hanya muncul pada kegagalan validasi.

**Kasus khusus**

| Situasi | Respons |
| --- | --- |
| URL tidak dikenal | `404` dengan `message` "Route tidak ditemukan" |
| JSON rusak | `400` dengan `message` "JSON tidak valid" |
| Error tak terduga | `500` dengan `message` "Terjadi kesalahan pada server". Detail error hanya dicetak ke console, tidak dikirim ke klien |

## Daftar Endpoint dan Contoh Body

### Kategori (hard delete)

| Method | URL | Fungsi | Status |
| --- | --- | --- | --- |
| GET | `/api/kategori` | Daftar semua kategori | 200 |
| GET | `/api/kategori/:id` | Detail satu kategori | 200, 400, 404 |
| POST | `/api/kategori` | Tambah kategori | 201, 400, 409 |
| DELETE | `/api/kategori/:id` | Hapus permanen (`DELETE FROM`) | 204, 400, 404, 409 |

**POST `/api/kategori`**

```json
{
  "nama_kategori": "Aksesoris",
  "deskripsi": "Aksesoris pelengkap"
}
```

Respons `201`:

```json
{
  "status": "success",
  "message": "Kategori berhasil ditambahkan",
  "data": {
    "id": 4,
    "nama_kategori": "Aksesoris",
    "deskripsi": "Aksesoris pelengkap",
    "created_at": "2026-11-26T10:00:00.000Z"
  }
}
```

**DELETE `/api/kategori/:id` ketika masih dipakai produk** membalas `409`:

```json
{
  "status": "error",
  "message": "Kategori tidak dapat dihapus karena masih digunakan oleh produk"
}
```

### Produk (soft delete)

| Method | URL | Fungsi | Status |
| --- | --- | --- | --- |
| GET | `/api/produk` | Daftar produk aktif beserta `count` | 200 |
| GET | `/api/produk/:id` | Detail satu produk aktif | 200, 400, 404 |
| GET | `/api/kategori/:id/produk` | Produk aktif milik satu kategori (data kosong tetap 200) | 200, 400, 404 |
| POST | `/api/produk` | Tambah produk | 201, 400, 409, 422 |
| PUT | `/api/produk/:id` | Ganti seluruh data, semua field wajib | 200, 400, 404, 409, 422 |
| PATCH | `/api/produk/:id` | Ubah sebagian field | 200, 400, 404, 409, 422 |
| DELETE | `/api/produk/:id` | Soft delete (isi `deleted_at`) | 204, 400, 404 |
| PATCH | `/api/produk/:id/restore` | Pulihkan produk yang di-soft delete | 200, 400, 404 |

**POST dan PUT `/api/produk`** (kelima field wajib)

```json
{
  "kategori_id": 1,
  "kode_produk": "PRD-010",
  "nama_produk": "Headset Gaming",
  "harga": 350000,
  "stok": 12
}
```

Respons `201` (POST):

```json
{
  "status": "success",
  "message": "Produk berhasil ditambahkan",
  "data": {
    "id": 6,
    "kategori_id": 1,
    "kode_produk": "PRD-010",
    "nama_produk": "Headset Gaming",
    "harga": 350000,
    "stok": 12,
    "created_at": "2026-11-26T10:00:00.000Z",
    "deleted_at": null
  }
}
```

**PATCH `/api/produk/:id`** (minimal satu field, hanya field yang dikirim yang berubah)

```json
{
  "stok": 40
}
```

**DELETE `/api/produk/:id`** dan **PATCH `/api/produk/:id/restore`** tidak memerlukan body. Soft delete membalas `204` tanpa body, restore membalas `200` dengan data produk yang `deleted_at`-nya kembali `null`.

### Nilai tambah
 
| Method | URL | Fungsi | Status |
| --- | --- | --- | --- |
| DELETE | `/api/produk/:id/permanent` | Hard delete pada tabel anak, hanya untuk produk yang sudah di-soft delete | 204, 400, 404, 409 |
| GET | `/api/produk?kategori_id=1` | Daftar produk aktif, difilter berdasarkan kategori | 200, 400 |
 
**DELETE `/api/produk/:id/permanent`**
 
| Kondisi produk | Respons |
| --- | --- |
| Sudah di-soft delete | `204` tanpa body, baris dihapus permanen dengan `DELETE FROM` |
| Masih aktif | `409` dengan pesan agar melakukan soft delete terlebih dahulu |
| Tidak ada (termasuk setelah dihapus permanen) | `404` |
| Format id salah | `400` |
 
Produk yang sudah dihapus permanen tidak bisa dipulihkan lagi (`restore` membalas `404`). Setelah semua produk milik sebuah kategori dihapus permanen, kategori tersebut baru dapat di-hard delete (lihat bagian Keputusan Desain nomor 3).
 
**GET `/api/produk?kategori_id=1`** hanya mengembalikan produk aktif milik kategori tersebut, lengkap dengan `count`. Nilai `kategori_id` yang bukan bilangan bulat >= 1 dibalas `400` dengan field `errors`. Kategori yang tidak ada atau tanpa produk tetap dibalas `200` dengan `data` kosong.

### Ringkasan arti kode status

| Status | Dipakai untuk |
| --- | --- |
| 200 | Berhasil mengambil, mengubah, atau memulihkan data |
| 201 | Berhasil menambah data |
| 204 | Berhasil menghapus (soft delete atau hard delete), tanpa body |
| 400 | Format id salah, validasi gagal, JSON rusak, PUT kurang field, atau PATCH dengan body kosong |
| 404 | Data tidak ada, sudah di-soft delete, atau route tidak dikenal. Pada restore: produk masih aktif atau tidak ada |
| 409 | Pelanggaran UNIQUE (`23505`), atau hard delete kategori yang masih dirujuk produk (`23503`) |
| 422 | `kategori_id` pada produk tidak ada di tabel kategori (`23503` pada INSERT atau UPDATE) |
| 500 | Error server tak terduga, dengan pesan umum |

## Keputusan Desain

### 1. Alasan memilih PUT dan PATCH

Keduanya disediakan karena kebutuhan klien berbeda.

- **PUT** mengganti seluruh representasi produk. Kelima field (`kategori_id`, `kode_produk`, `nama_produk`, `harga`, `stok`) wajib dikirim, dan request yang kurang field ditolak `400`. Hasilnya dapat diprediksi: data akhir persis sama dengan body. Cocok untuk form edit lengkap.
- **PATCH** hanya mengubah field yang dikirim. Cocok untuk perubahan kecil dan sering, misalnya memperbarui `stok` saja tanpa harus mengirim ulang data lain. Body `{}` ditolak `400` karena tidak ada yang diubah. Query UPDATE dibangun dari daftar field yang diizinkan (whitelist), dan nilainya tetap berparameter.

Keduanya berlaku hanya untuk produk aktif (`deleted_at IS NULL`).

### 2. Perilaku soft delete terhadap UNIQUE

Produk yang di-soft delete tetap berada di tabel, sehingga constraint UNIQUE pada `kode_produk` tetap berlaku untuk baris tersebut. Akibatnya, membuat produk baru dengan `kode_produk` milik produk yang sudah di-soft delete dibalas `409 Conflict`.

Alasan keputusan ini:

- Restore tetap aman. Jika kode boleh dipakai ulang, produk yang dipulihkan bisa bentrok dengan produk baru berkode sama dan restore gagal dengan error UNIQUE.
- Kode produk tetap merujuk ke satu barang. Kode yang sama tidak berpindah ke barang lain, sehingga riwayat data tidak membingungkan.
- Implementasinya sederhana dan konsisten dengan skema yang diminta (`kode_produk VARCHAR(20) NOT NULL UNIQUE`), tanpa partial index.

Konsekuensi: klien perlu memulihkan produk lama atau memakai kode lain. Bila nanti kode ingin boleh dipakai ulang, solusinya mengganti UNIQUE biasa dengan partial unique index `WHERE deleted_at IS NULL`, dengan konsekuensi restore harus memeriksa bentrokan.

### 3. Perilaku soft delete terhadap foreign key

Produk yang di-soft delete masih menyimpan `kategori_id`, sehingga masih merujuk ke kategorinya. Akibatnya, **hard delete kategori tetap ditolak `409` selama masih ada baris produk yang merujuknya, termasuk yang sudah di-soft delete**. Foreign key bekerja pada tingkat baris di tabel, bukan pada status aktif atau tidaknya baris.

Untuk menghapus kategori seperti itu, baris produk terkait harus lebih dulu dihapus permanen dari tabel. Perilaku ini sengaja dipertahankan agar integritas referensi tidak bergantung pada logika aplikasi, dan agar produk yang di-soft delete tetap bisa dipulihkan dengan kategori yang masih ada.

### 4. Alasan hard delete pada tabel induk

- `kategori` hanya berisi data pengelompokan yang ringan, tanpa nilai historis seperti transaksi atau stok.
- Penghapusan sudah dilindungi foreign key: kategori yang masih dipakai tidak bisa terhapus (`409`), sehingga risiko kehilangan referensi tidak ada.
- Soft delete pada kategori akan menambah kerumitan (filter di setiap query, aturan UNIQUE pada `nama_kategori`) tanpa manfaat yang sepadan.
- Produk yang punya riwayat (stok, harga) lebih layak dipulihkan, sehingga soft delete dipakai di sana.

### 5. Keputusan lain

- **Status 409 dan 422 dibedakan.** Kode PostgreSQL `23503` dipakai pada dua operasi berbeda. Pada hapus kategori, artinya data masih dipakai (`409`). Pada INSERT atau UPDATE produk, artinya `kategori_id` tidak ada (`422`).
- **Pesan error PostgreSQL tidak dikirim ke klien.** Controller hanya menerjemahkan kode `23505` dan `23503`. Error lain diteruskan ke error handler terpusat, yang membalas `500` dengan pesan umum dan mencetak detailnya ke console.
- **Endpoint nested** `GET /api/kategori/:id/produk` memeriksa dulu apakah kategori ada (`404` bila tidak), lalu mengembalikan produk aktif. Kategori tanpa produk tetap `200` dengan `data` kosong.
- **Pengisian `deleted_at` hanya lewat UPDATE.** Soft delete dan restore memakai kondisi pada klausa `WHERE` (`deleted_at IS NULL` dan `deleted_at IS NOT NULL`), sehingga soft delete kedua dan restore pada produk aktif otomatis menghasilkan `404`.
