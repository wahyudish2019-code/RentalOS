"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Activity, CarFront, CircleDollarSign, LogOut, Plus, Search, ShieldCheck, Users, X } from "lucide-react";

type Vehicle = {
  id: string;
  name: string;
  plate_number: string;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  status?: string | null;
};

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [tenantName, setTenantName] = useState("");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [vehicleName, setVehicleName] = useState("");
  const [plate, setPlate] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("available");
  const [message, setMessage] = useState("");
  const [tenantId, setTenantId] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!supabase || !session?.user) return;
    const { data: membership, error: membershipError } = await supabase
      .from("memberships")
      .select("tenant_id")
      .eq("user_id", session.user.id)
      .limit(1)
      .maybeSingle();

    if (membershipError) {
      setMessage(membershipError.message);
      return;
    }

    if (membership?.tenant_id) {
      setTenantId(membership.tenant_id);
      const { data: tenant, error: tenantError } = await supabase
        .from("tenants")
        .select("name")
        .eq("id", membership.tenant_id)
        .maybeSingle();
      if (tenantError) setMessage(tenantError.message);
      setTenantName(tenant?.name || "Workspace RentalOS");
      await loadVehicles(membership.tenant_id);
    } else {
      setTenantId(null);
      setVehicles([]);
      setMessage("Akun berhasil masuk. Buat workspace perusahaan untuk mulai menggunakan RentalOS.");
    }
  }, [session]);

  useEffect(() => {
    if (session?.user) void loadWorkspace();
  }, [session, loadWorkspace]);

  async function loadVehicles(id = tenantId) {
    if (!supabase || !id) return;
    const { data, error } = await supabase
      .from("vehicles")
      .select("id,name,plate_number,brand,model,year,status")
      .eq("tenant_id", id)
      .order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    else setVehicles((data || []) as Vehicle[]);
  }

  async function handleAuth(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setMessage(result.error.message);
    else if (authMode === "signup") setMessage("Pendaftaran berhasil. Periksa email jika konfirmasi diaktifkan.");
  }

  async function createWorkspace(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !session?.user || !tenantName.trim()) return;
    setMessage("");
    const { data: tenant, error } = await supabase
      .from("tenants")
      .insert({ name: tenantName.trim(), owner_user_id: session.user.id, slug: tenantName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })
      .select("id,name")
      .single();
    if (error) { setMessage(error.message); return; }
    const { error: memberError } = await supabase.from("memberships").insert({
      tenant_id: tenant.id, user_id: session.user.id, role: "owner"
    });
    if (memberError) { setMessage(memberError.message); return; }
    setTenantId(tenant.id);
    setMessage("Workspace berhasil dibuat.");
    await loadVehicles(tenant.id);
  }

  async function addVehicle(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !tenantId) return;
    const { error } = await supabase.from("vehicles").insert({
      tenant_id: tenantId,
      name: vehicleName.trim(),
      plate_number: plate.trim().toUpperCase(),
      brand: brand.trim() || null,
      model: model.trim() || null,
      year: year ? Number(year) : null,
      status
    });
    if (error) setMessage(error.message);
    else {
      setMessage("Kendaraan berhasil ditambahkan.");
      setShowForm(false);
      setVehicleName(""); setPlate(""); setBrand(""); setModel(""); setYear("");
      await loadVehicles();
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
  }

  const filtered = useMemo(() => vehicles.filter(v =>
    [v.name, v.plate_number, v.brand || "", v.model || ""].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [vehicles, query]);

  if (loading) return <main className="center-screen"><div className="loader" /><p>Menyiapkan RentalOS...</p></main>;

  if (!supabase) return <main className="center-screen"><section className="auth-card"><div className="brand-mark">R</div><h1>RentalOS Indonesia</h1><p>Konfigurasi Supabase belum tersedia. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di environment Vercel.</p></section></main>;

  if (!session) return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark">R</div>
        <span className="eyebrow">RENTAL MANAGEMENT SYSTEM</span>
        <h1>Kelola bisnis rental lebih mudah.</h1>
        <p className="muted">Satu ruang kerja untuk armada, pelanggan, booking, kontrak, dan pembayaran.</p>
        <form onSubmit={handleAuth} className="stack">
          <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@bisnis.com" /></label>
          <label>Password<input type="password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter" /></label>
          <button className="primary" type="submit">{authMode === "login" ? "Masuk" : "Buat akun"}</button>
        </form>
        <button className="text-button" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}</button>
        {message && <p className="notice">{message}</p>}
      </section>
    </main>
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark small">R</div><div><strong>RentalOS</strong><small>INDONESIA</small></div></div>
        <div className="side-label">WORKSPACE</div>
        <div className="workspace-pill">{tenantName || "Perusahaan Rental"}</div>
        <div className="side-label">MENU UTAMA</div>
        <div className="nav-item active"><CarFront size={18}/> Armada</div>
        <div className="nav-item"><Users size={18}/> Pelanggan <span>Segera</span></div>
        <div className="nav-item"><Activity size={18}/> Booking <span>Segera</span></div>
        <div className="nav-item"><CircleDollarSign size={18}/> Pembayaran <span>Segera</span></div>
        <div className="sidebar-bottom"><ShieldCheck size={17}/> Data terisolasi per perusahaan</div>
      </aside>
      <section className="main-area">
        <header className="topbar"><div><span className="eyebrow">DASHBOARD</span><h1>Manajemen Armada</h1></div><button className="ghost" onClick={signOut}><LogOut size={16}/> Keluar</button></header>
        {message && <div className="notice inline-notice">{message}<button onClick={() => setMessage("")}><X size={15}/></button></div>}
        {!tenantId ? (
          <section className="panel workspace-create"><h2>Buat workspace perusahaan</h2><p className="muted">Workspace memisahkan data setiap perusahaan rental.</p><form onSubmit={createWorkspace} className="inline-form"><input value={tenantName} onChange={e => setTenantName(e.target.value)} placeholder="Nama perusahaan rental" required/><button className="primary" type="submit">Buat workspace</button></form></section>
        ) : (
          <>
            <div className="stats-grid"><div className="stat-card"><span>Total kendaraan</span><strong>{vehicles.length}</strong><CarFront/></div><div className="stat-card"><span>Tersedia</span><strong>{vehicles.filter(v => v.status === "available").length}</strong><Activity/></div><div className="stat-card"><span>Disewa</span><strong>{vehicles.filter(v => v.status === "rented").length}</strong><CircleDollarSign/></div></div>
            <section className="panel">
              <div className="panel-heading"><div><h2>Daftar kendaraan</h2><p className="muted">Kelola kendaraan yang dimiliki atau dikelola.</p></div><button className="primary" onClick={() => setShowForm(true)}><Plus size={17}/> Tambah kendaraan</button></div>
              <div className="search-wrap"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama kendaraan atau nomor polisi..."/></div>
              {showForm && <form className="vehicle-form" onSubmit={addVehicle}><div className="form-title"><strong>Tambah kendaraan</strong><button type="button" className="icon-button" onClick={() => setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label>Nama kendaraan<input required value={vehicleName} onChange={e => setVehicleName(e.target.value)} placeholder="Toyota Avanza"/></label><label>Nomor polisi<input required value={plate} onChange={e => setPlate(e.target.value)} placeholder="E 1234 AB"/></label><label>Brand<input value={brand} onChange={e => setBrand(e.target.value)} placeholder="Toyota"/></label><label>Model<input value={model} onChange={e => setModel(e.target.value)} placeholder="Avanza"/></label><label>Tahun<input type="number" value={year} onChange={e => setYear(e.target.value)} placeholder="2022"/></label><label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="available">Tersedia</option><option value="rented">Disewa</option><option value="maintenance">Perawatan</option></select></label></div><button className="primary" type="submit">Simpan kendaraan</button></form>}
              <div className="vehicle-list">{filtered.length ? filtered.map(v => <article className="vehicle-row" key={v.id}><div className="vehicle-icon"><CarFront/></div><div className="vehicle-info"><strong>{v.name}</strong><span>{v.brand || ""} {v.model || ""} · {v.plate_number}</span></div><span className={`status status-${v.status || "available"}`}>{v.status === "rented" ? "Disewa" : v.status === "maintenance" ? "Perawatan" : "Tersedia"}</span></article>) : <div className="empty-state"><CarFront size={30}/><strong>Belum ada kendaraan</strong><span>Tambahkan kendaraan pertama ke armada.</span></div>}</div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}