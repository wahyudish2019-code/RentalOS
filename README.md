# RentalOS Indonesia

SaaS manajemen rental kendaraan berbasis Next.js dan Supabase dengan fondasi multi-tenant.

## Fitur MVP saat ini
- Autentikasi email/password melalui Supabase Auth.
- Pembuatan workspace perusahaan.
- Dashboard ringkas armada.
- Tambah, cari, dan tampilkan kendaraan.
- Pemisahan data tenant melalui Row Level Security (RLS) di database.

## Teknologi
- Next.js 15
- React 19
- TypeScript
- Supabase

## Menjalankan lokal
1. Salin `.env.example` menjadi `.env.local`.
2. Isi URL Supabase dan publishable/anon key.
3. Jalankan:

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Environment variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Jangan pernah memasukkan Supabase service role key ke frontend atau repository.

## Status pengembangan
Ini adalah MVP awal. Modul booking, kontrak, pembayaran, undangan anggota, billing SaaS, dan white-label domain belum tersedia. Pastikan skema database dan policy RLS diuji di staging sebelum digunakan untuk data operasional.
