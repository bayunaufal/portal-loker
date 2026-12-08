"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Briefcase,
  Building2,
  FileText,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import BrandLogo from "../../components/BrandLogo";

const OPSI_PENGALAMAN = [
  "Fresh Graduate",
  "Kurang dari 1 Tahun",
  "1 - 2 Tahun",
  "2 - 5 Tahun",
  "5+ Tahun",
  "Tanpa Pengalaman",
];

const OPSI_PENDIDIKAN = [
  "SMA/SMK",
  "D1/D2/D3",
  "S1",
  "S2",
  "Semua Jenjang",
];

const OPSI_TIPE_KERJA = [
  "Full Time - WFO",
  "Full Time - WFH",
  "Full Time - Hybrid",
  "Part Time - WFO",
  "Part Time - WFH",
  "Part Time - Hybrid",
  "Kontrak - WFO",
  "Kontrak - Hybrid",
  "Magang / Internship",
  "Freelance / Remote",
];

const OPSI_INDUSTRI = [
  "Operasional & Teknik",
  "Teknologi & Informasi (IT)",
  "Keuangan, Akuntansi & Perbankan",
  "Pemasaran, Sales & Digital Marketing",
  "Sumber Daya Manusia (HR) & Legal",
  "Kesehatan, Medis & Farmasi",
  "Pendidikan & Pelatihan",
  "Konstruksi, Properti & Arsitektur",
  "Manufaktur, Pabrik & Otomotif",
  "Logistik, Transportasi & Supply Chain",
  "Kuliner, F&B & Perhotelan",
  "Retail, E-Commerce & Distribusi",
  "Media, Desain, Kreatif & Konten",
  "Administrasi, Sekretaris & Customer Service",
];

const FORM_LOWONGAN_KOSONG = {
  id_perusahaan: "",
  id_kategori: "",
  industri: "Operasional & Teknik",
  id_lokasi: "",
  posisi: "",
  tipe_kerja: "Full Time - WFO",
  gaji: "",
  pengalaman: "Fresh Graduate",
  pendidikan_min: "Min. SMA/SMK",
  batas_lamaran: "",
  status: "Dibuka",
  deskripsi: "",
  kualifikasi: "",
};

const FORM_PERUSAHAAN_KOSONG = {
  nama_perusahaan: "",
  nama_brand: "",
  bidang_industri: "Teknologi & Informasi (IT)",
  ukuran_perusahaan: "50 - 200 karyawan",
  alamat: "",
  email: "",
  nama_rekruter: "",
  username: "",
  password: "",
};

function formatRupiah(nilai: string | number): string {
  const angka = String(nilai || "").replace(/\D/g, "");
  if (!angka) return "";
  return `Rp ${Number(angka).toLocaleString("id-ID")}`;
}

export default function SuperAdminPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [adminNama, setAdminNama] = useState("Super Admin");

  const [tab, setTab] = useState<"lowongan" | "perusahaan" | "lamaran" | "chat">("lowongan");
  const [loading, setLoading] = useState(true);

  const [lowonganList, setLowonganList] = useState<any[]>([]);
  const [perusahaanList, setPerusahaanList] = useState<any[]>([]);
  const [lamaranList, setLamaranList] = useState<any[]>([]);
  const [chatList, setChatList] = useState<any[]>([]);
  const [kategoriList, setKategoriList] = useState<any[]>([]);
  const [lokasiList, setLokasiList] = useState<any[]>([]);

  // Modal CRUD Lowongan
  const [openLowonganModal, setOpenLowonganModal] = useState(false);
  const [editingLowonganId, setEditingLowonganId] = useState<number | null>(null);
  const [submittingLowongan, setSubmittingLowongan] = useState(false);
  const [formLowongan, setFormLowongan] = useState(FORM_LOWONGAN_KOSONG);

  // Modal CRUD Perusahaan
  const [openPerusahaanModal, setOpenPerusahaanModal] = useState(false);
  const [editingPerusahaanId, setEditingPerusahaanId] = useState<number | null>(null);
  const [submittingPerusahaan, setSubmittingPerusahaan] = useState(false);
  const [formPerusahaan, setFormPerusahaan] = useState(FORM_PERUSAHAAN_KOSONG);

  useEffect(() => {
    const isLogin = localStorage.getItem("admin_login");
    const role = localStorage.getItem("admin_role");

    if (!isLogin) {
      router.push("/login?role=rekruter");
      return;
    }

    if (role !== "super_admin") {
      router.push("/admin");
      return;
    }

    setAdminNama(localStorage.getItem("admin_nama") || "Super Admin");
    setAuthorized(true);
    muatSemuaData();
  }, [router]);

  async function muatSemuaData() {
    setLoading(true);
    const [resLowongan, resPerusahaan, resLamaran, resChat, resKategori, resLokasi] =
      await Promise.all([
        supabase
          .from("lowongan")
          .select("*, perusahaan(nama_perusahaan), kategori(nama_kategori), lokasi(nama_kota)")
          .order("id_lowongan", { ascending: false }),
        supabase.from("perusahaan").select("*").order("id_perusahaan", { ascending: false }),
        supabase
          .from("lamaran")
          .select("*, lowongan(posisi, id_perusahaan, perusahaan(nama_perusahaan))")
          .order("id_lamaran", { ascending: false }),
        supabase
          .from("pesan_chat")
          .select("*, lowongan(posisi, perusahaan(nama_perusahaan))")
          .order("id_pesan", { ascending: false }),
        supabase.from("kategori").select("*"),
        supabase.from("lokasi").select("*"),
      ]);

    setLowonganList(resLowongan.data || []);
    setPerusahaanList(resPerusahaan.data || []);
    setLamaranList(resLamaran.data || []);
    setChatList(resChat.data || []);
    setKategoriList(resKategori.data || []);
    setLokasiList(resLokasi.data || []);
    setLoading(false);
  }

  // --- CRUD LOWONGAN ---
  function bukaTambahLowongan() {
    setEditingLowonganId(null);
    setFormLowongan(FORM_LOWONGAN_KOSONG);
    setOpenLowonganModal(true);
  }

  function bukaEditLowongan(item: any) {
    setEditingLowonganId(item.id_lowongan);
    setFormLowongan({
      id_perusahaan: item.id_perusahaan ? String(item.id_perusahaan) : "",
      id_kategori: item.id_kategori ? String(item.id_kategori) : "",
      industri: item.industri || "Operasional & Teknik",
      id_lokasi: item.id_lokasi ? String(item.id_lokasi) : "",
      posisi: item.posisi || "",
      tipe_kerja:
        item.tipe_kerja || `${item.jenis || "Full Time"} - ${item.sistem_kerja || "WFO"}`,
      gaji: formatRupiah(item.gaji) || item.gaji || "",
      pengalaman: item.pengalaman || "Fresh Graduate",
      pendidikan_min: item.pendidikan_min || "SMA/SMK",
      batas_lamaran: item.batas_lamaran ? String(item.batas_lamaran).slice(0, 10) : "",
      status: item.status || "Dibuka",
      deskripsi: item.deskripsi || "",
      kualifikasi: item.kualifikasi || "",
    });
    setOpenLowonganModal(true);
  }

  async function handleSimpanLowongan(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLowongan(true);

    const bagianTipe = formLowongan.tipe_kerja.split(" - ");
    const jenisKerja = bagianTipe[0] || formLowongan.tipe_kerja;
    const sistemKerja = bagianTipe[1] || "WFO";
    const gajiTerformat = formatRupiah(formLowongan.gaji) || formLowongan.gaji.trim();

    const payload: Record<string, any> = {
      id_perusahaan: Number(formLowongan.id_perusahaan),
      id_kategori: formLowongan.id_kategori ? Number(formLowongan.id_kategori) : null,
      id_lokasi: formLowongan.id_lokasi ? Number(formLowongan.id_lokasi) : null,
      posisi: formLowongan.posisi,
      jenis: jenisKerja,
      sistem_kerja: sistemKerja,
      tipe_kerja: formLowongan.tipe_kerja,
      industri: formLowongan.industri,
      gaji: gajiTerformat,
      pengalaman: formLowongan.pengalaman,
      pendidikan_min: formLowongan.pendidikan_min,
      batas_lamaran: formLowongan.batas_lamaran ? formLowongan.batas_lamaran : null,
      status: formLowongan.status,
      deskripsi: formLowongan.deskripsi,
      kualifikasi: formLowongan.kualifikasi,
    };

    const res = editingLowonganId
      ? await supabase.from("lowongan").update(payload).eq("id_lowongan", editingLowonganId)
      : await supabase.from("lowongan").insert([payload]);

    setSubmittingLowongan(false);

    if (!res.error) {
      setOpenLowonganModal(false);
      setEditingLowonganId(null);
      setFormLowongan(FORM_LOWONGAN_KOSONG);
      muatSemuaData();
    } else {
      alert("Gagal menyimpan lowongan: " + res.error.message);
    }
  }

  async function handleHapusLowongan(id: number) {
    if (!confirm("Hapus lowongan ini dari platform?")) return;
    const { error } = await supabase.from("lowongan").delete().eq("id_lowongan", id);
    if (error) {
      alert("Gagal menghapus lowongan: " + error.message);
      return;
    }
    muatSemuaData();
  }

  // --- CRUD PERUSAHAAN ---
  function bukaTambahPerusahaan() {
    setEditingPerusahaanId(null);
    setFormPerusahaan(FORM_PERUSAHAAN_KOSONG);
    setOpenPerusahaanModal(true);
  }

  function bukaEditPerusahaan(p: any) {
    setEditingPerusahaanId(p.id_perusahaan);
    setFormPerusahaan({
      nama_perusahaan: p.nama_perusahaan || "",
      nama_brand: p.nama_brand || "",
      bidang_industri: p.bidang_industri || "Teknologi & Informasi (IT)",
      ukuran_perusahaan: p.ukuran_perusahaan || "50 - 200 karyawan",
      alamat: p.alamat || "",
      email: p.email || "",
      nama_rekruter: p.nama_rekruter || "",
      username: p.username || "",
      password: p.password || "",
    });
    setOpenPerusahaanModal(true);
  }

  async function handleSimpanPerusahaan(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingPerusahaan(true);

    const payload: Record<string, any> = {
      nama_perusahaan: formPerusahaan.nama_perusahaan,
      nama_brand: formPerusahaan.nama_brand || formPerusahaan.nama_perusahaan,
      bidang_industri: formPerusahaan.bidang_industri,
      ukuran_perusahaan: formPerusahaan.ukuran_perusahaan,
      alamat: formPerusahaan.alamat,
      email: formPerusahaan.email,
      nama_rekruter: formPerusahaan.nama_rekruter,
      username: formPerusahaan.username,
      password: formPerusahaan.password,
    };

    const res = editingPerusahaanId
      ? await supabase
          .from("perusahaan")
          .update(payload)
          .eq("id_perusahaan", editingPerusahaanId)
      : await supabase.from("perusahaan").insert([payload]);

    setSubmittingPerusahaan(false);

    if (!res.error) {
      setOpenPerusahaanModal(false);
      setEditingPerusahaanId(null);
      setFormPerusahaan(FORM_PERUSAHAAN_KOSONG);
      muatSemuaData();
    } else {
      alert("Gagal menyimpan perusahaan: " + res.error.message);
    }
  }

  async function handleHapusPerusahaan(id: number) {
    if (!confirm("Hapus akun perusahaan ini?")) return;
    const { error } = await supabase.from("perusahaan").delete().eq("id_perusahaan", id);
    if (error) {
      alert("Gagal menghapus perusahaan: " + error.message);
      return;
    }
    muatSemuaData();
  }

  // --- UPDATE & DELETE LAMARAN / CHAT ---
  async function handleUbahStatusLamaran(idLamaran: number, statusBaru: string) {
    const { error } = await supabase
      .from("lamaran")
      .update({ status_lamaran: statusBaru })
      .eq("id_lamaran", idLamaran);
    if (error) {
      alert("Gagal mengubah status lamaran: " + error.message);
      return;
    }
    muatSemuaData();
  }

  async function handleHapusLamaran(idLamaran: number) {
    if (!confirm("Hapus data lamaran ini?")) return;
    const { error } = await supabase.from("lamaran").delete().eq("id_lamaran", idLamaran);
    if (error) {
      alert("Gagal menghapus lamaran: " + error.message);
      return;
    }
    muatSemuaData();
  }

  async function handleHapusChat(idPesan: number) {
    if (!confirm("Hapus pesan chat ini?")) return;
    const { error } = await supabase.from("pesan_chat").delete().eq("id_pesan", idPesan);
    if (error) {
      alert("Gagal menghapus chat: " + error.message);
      return;
    }
    muatSemuaData();
  }

  function handleLogout() {
    localStorage.removeItem("admin_login");
    localStorage.removeItem("admin_role");
    localStorage.removeItem("admin_perusahaan_id");
    localStorage.removeItem("admin_nama");
    router.push("/login?role=rekruter");
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Memeriksa akses Super Admin...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size={32} />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Admin Platform</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-semibold text-slate-600">
              {adminNama}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Dashboard Pengelola TemuKarir
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              CRUD penuh ke seluruh perusahaan, lowongan, lamaran, dan pesan chat di aplikasi.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={bukaTambahPerusahaan}
              className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Perusahaan</span>
            </button>
            <button
              type="button"
              onClick={bukaTambahLowongan}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Lowongan</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Lowongan</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{lowonganList.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Perusahaan</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{perusahaanList.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Lamaran</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{lamaranList.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Pesan Chat</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{chatList.length}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("lowongan")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === "lowongan"
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Semua Lowongan</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("perusahaan")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === "perusahaan"
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Perusahaan</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("lamaran")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === "lamaran"
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Semua Lamaran</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("chat")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === "chat"
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Semua Chat</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Memuat data platform...
          </div>
        ) : tab === "lowongan" ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Posisi</th>
                  <th className="py-3 px-4">Perusahaan</th>
                  <th className="py-3 px-4">Tipe &amp; Gaji</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowonganList.map((item) => (
                  <tr key={item.id_lowongan}>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{item.posisi}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        {item.pengalaman || "Fresh Graduate"} •{" "}
                        {item.pendidikan_min || "SMA/SMK"}
                      </div>
                    </td>
                    <td className="py-3 px-4">{item.perusahaan?.nama_perusahaan || "-"}</td>
                    <td className="py-3 px-4">
                      <div>
                        {item.tipe_kerja ||
                          `${item.jenis || "Full Time"} - ${item.sistem_kerja || "WFO"}`}
                      </div>
                      <div className="text-xs font-semibold text-blue-700">
                        {formatRupiah(item.gaji) || item.gaji}
                      </div>
                    </td>
                    <td className="py-3 px-4">{item.lokasi?.nama_kota || "-"}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => bukaEditLowongan(item)}
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapusLowongan(item.id_lowongan)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === "perusahaan" ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Nama Perusahaan</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {perusahaanList.map((p) => (
                  <tr key={p.id_perusahaan}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{p.nama_perusahaan}</td>
                    <td className="py-3 px-4">{p.username || "-"}</td>
                    <td className="py-3 px-4">{p.email || "-"}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => bukaEditPerusahaan(p)}
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapusPerusahaan(p.id_perusahaan)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === "lamaran" ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Pelamar</th>
                  <th className="py-3 px-4">Posisi</th>
                  <th className="py-3 px-4">Perusahaan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lamaranList.map((l) => (
                  <tr key={l.id_lamaran}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{l.nama_pelamar}</td>
                    <td className="py-3 px-4">{l.lowongan?.posisi || "-"}</td>
                    <td className="py-3 px-4">
                      {l.lowongan?.perusahaan?.nama_perusahaan || "-"}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={l.status_lamaran || "Menunggu"}
                        onChange={(e) => handleUbahStatusLamaran(l.id_lamaran, e.target.value)}
                        className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        <option value="Menunggu">Menunggu</option>
                        <option value="Diproses">Diproses</option>
                        <option value="Diterima">Diterima</option>
                        <option value="Ditolak">Ditolak</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleHapusLamaran(l.id_lamaran)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {chatList.map((c) => (
              <div key={c.id_pesan} className="p-4 text-xs sm:text-sm space-y-1">
                <div className="flex justify-between items-center font-semibold text-slate-900">
                  <span>
                    {c.nama_pelamar} ({c.pengirim})
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      {c.lowongan?.posisi} • {c.lowongan?.perusahaan?.nama_perusahaan}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleHapusChat(c.id_pesan)}
                      className="text-rose-600 hover:underline text-xs font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
                <p className="text-slate-600">{c.isi_pesan}</p>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Tambah / Edit Lowongan */}
      {openLowonganModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingLowonganId
                  ? "Edit Lowongan (Super Admin)"
                  : "Tambah Lowongan (Super Admin)"}
              </h2>
              <button
                type="button"
                onClick={() => setOpenLowonganModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSimpanLowongan}
              className="p-6 space-y-3 max-h-[82vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">Perusahaan</label>
                <select
                  required
                  value={formLowongan.id_perusahaan}
                  onChange={(e) =>
                    setFormLowongan({ ...formLowongan, id_perusahaan: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="">Pilih Perusahaan</option>
                  {perusahaanList.map((p) => (
                    <option key={p.id_perusahaan} value={p.id_perusahaan}>
                      {p.nama_perusahaan}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Posisi</label>
                <input
                  type="text"
                  required
                  value={formLowongan.posisi}
                  onChange={(e) => setFormLowongan({ ...formLowongan, posisi: e.target.value })}
                  placeholder="Contoh: Manager / Staff Admin"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Industri / Bidang</label>
                  <select
                    value={formLowongan.industri}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, industri: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {OPSI_INDUSTRI.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori Lowongan</label>
                  <select
                    value={formLowongan.id_kategori}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, id_kategori: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">Pilih Kategori</option>
                    {kategoriList.map((k) => (
                      <option key={k.id_kategori} value={k.id_kategori}>
                        {k.nama_kategori}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipe &amp; Sistem Kerja</label>
                  <select
                    value={formLowongan.tipe_kerja}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, tipe_kerja: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {OPSI_TIPE_KERJA.map((tipe) => (
                      <option key={tipe} value={tipe}>
                        {tipe}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Lokasi</label>
                  <select
                    value={formLowongan.id_lokasi}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, id_lokasi: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">Pilih Lokasi</option>
                    {lokasiList.map((l) => (
                      <option key={l.id_lokasi} value={l.id_lokasi}>
                        {l.nama_kota}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Pengalaman</label>
                  <select
                    value={formLowongan.pengalaman}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, pengalaman: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {OPSI_PENGALAMAN.map((exp) => (
                      <option key={exp} value={exp}>
                        {exp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Pendidikan Minimal</label>
                  <select
                    value={formLowongan.pendidikan_min}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, pendidikan_min: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {OPSI_PENDIDIKAN.map((edu) => (
                      <option key={edu} value={edu}>
                        {edu}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Gaji
                  </label>
                  <input
                    type="text"
                    required
                    value={formLowongan.gaji}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, gaji: formatRupiah(e.target.value) })
                    }
                    placeholder="Contoh: Rp 10.000.000"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Batas Lamaran (Opsional)
                  </label>
                  <input
                    type="date"
                    value={formLowongan.batas_lamaran}
                    onChange={(e) =>
                      setFormLowongan({ ...formLowongan, batas_lamaran: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Status Lowongan</label>
                <select
                  value={formLowongan.status}
                  onChange={(e) => setFormLowongan({ ...formLowongan, status: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="Dibuka">Dibuka</option>
                  <option value="Ditutup">Ditutup</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  required
                  value={formLowongan.deskripsi}
                  onChange={(e) =>
                    setFormLowongan({ ...formLowongan, deskripsi: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Kualifikasi</label>
                <textarea
                  rows={2}
                  required
                  value={formLowongan.kualifikasi}
                  onChange={(e) =>
                    setFormLowongan({ ...formLowongan, kualifikasi: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submittingLowongan}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
              >
                {submittingLowongan
                  ? "Menyimpan..."
                  : editingLowonganId
                  ? "Simpan Perubahan"
                  : "Simpan Lowongan"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Perusahaan */}
      {openPerusahaanModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingPerusahaanId ? "Edit Perusahaan" : "Tambah Perusahaan"}
              </h2>
              <button
                type="button"
                onClick={() => setOpenPerusahaanModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSimpanPerusahaan}
              className="p-6 space-y-3 max-h-[82vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Perusahaan</label>
                <input
                  type="text"
                  required
                  value={formPerusahaan.nama_perusahaan}
                  onChange={(e) =>
                    setFormPerusahaan({ ...formPerusahaan, nama_perusahaan: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Brand</label>
                  <input
                    type="text"
                    value={formPerusahaan.nama_brand}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, nama_brand: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Industri</label>
                  <select
                    value={formPerusahaan.bidang_industri}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, bidang_industri: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {OPSI_INDUSTRI.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Username Login</label>
                  <input
                    type="text"
                    required
                    value={formPerusahaan.username}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, username: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Password Login</label>
                  <input
                    type="text"
                    required
                    value={formPerusahaan.password}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, password: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={formPerusahaan.email}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, email: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Rekruter</label>
                  <input
                    type="text"
                    value={formPerusahaan.nama_rekruter}
                    onChange={(e) =>
                      setFormPerusahaan({ ...formPerusahaan, nama_rekruter: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Alamat</label>
                <input
                  type="text"
                  required
                  value={formPerusahaan.alamat}
                  onChange={(e) =>
                    setFormPerusahaan({ ...formPerusahaan, alamat: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPerusahaan}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
              >
                {submittingPerusahaan
                  ? "Menyimpan..."
                  : editingPerusahaanId
                  ? "Simpan Perubahan"
                  : "Simpan Perusahaan"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}