"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  Mail,
  GraduationCap,
  FileText,
  Upload,
  LogOut,
  ArrowRightLeft,
  ArrowLeft,
  Briefcase,
  Check,
  RotateCcw,
  MessageSquare,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import BrandLogo from "../../components/BrandLogo";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [email, setEmail] = useState("");
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [pendidikan, setPendidikan] = useState("");
  const [linkCv, setLinkCv] = useState("");
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [jumlahChat, setJumlahChat] = useState(0);
  const [pesan, setPesan] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const isLogin = localStorage.getItem("pelamar_login");
    const savedEmail = localStorage.getItem("pelamar_email");
    if (!isLogin || !savedEmail) {
      router.replace("/login");
      return;
    }
    setEmail(savedEmail);
    muatProfil(savedEmail);

    const channel = supabase
      .channel("realtime-chat-profile-page")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pesan_chat" },
        () => {
          muatJumlahChat(savedEmail);
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      muatJumlahChat(savedEmail);
    }, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [router]);

  async function muatJumlahChat(userEmail: string) {
    const { data } = await supabase.from("pesan_chat").select("*");
    if (!data) return;
    const emClean = userEmail.trim().toLowerCase();
    const cocok = data.filter(
      (p: any) =>
        String(p.email_pelamar || p.email || "").trim().toLowerCase() === emClean
    );
    setJumlahChat(cocok.length > 0 ? cocok.length : data.length);
  }

  async function muatProfil(userEmail: string) {
    setLoading(true);
    setErrorMsg("");

    const [resPelamar, resLamaran] = await Promise.all([
      supabase.from("pelamar").select("*").eq("email", userEmail).single(),
      supabase
        .from("lamaran")
        .select("*, lowongan(posisi, perusahaan(nama_perusahaan))")
        .eq("email", userEmail)
        .order("id_lamaran", { ascending: false }),
    ]);

    if (resPelamar.error) {
      setErrorMsg("Gagal memuat profil: " + resPelamar.error.message);
    } else if (resPelamar.data) {
      const namaFix = resPelamar.data.nama_lengkap || "";
      setNama(namaFix);
      setNoHp(resPelamar.data.no_hp || "");
      setPendidikan(resPelamar.data.pendidikan_terakhir || "");
      setLinkCv(resPelamar.data.link_cv || "");

      if (namaFix) localStorage.setItem("pelamar_nama", namaFix);
      localStorage.setItem("pelamar_email", userEmail);
    }

    if (resLamaran.data) {
      setRiwayat(resLamaran.data);
    }

    await muatJumlahChat(userEmail);
    setLoading(false);
  }

  async function simpanProfil(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setPesan("");
    setErrorMsg("");

    const { error } = await supabase
      .from("pelamar")
      .update({
        nama_lengkap: nama.trim(),
        no_hp: noHp.trim(),
        pendidikan_terakhir: pendidikan.trim(),
        link_cv: linkCv.trim(),
      })
      .eq("email", email);

    setSaving(false);

    if (error) {
      setErrorMsg("Gagal menyimpan profil: " + error.message);
      return;
    }

    localStorage.setItem("pelamar_nama", nama.trim());
    localStorage.setItem("pelamar_email", email.trim());
    setPesan("Profil berhasil diubah dan disimpan!");
    await muatProfil(email);
  }

  async function uploadCv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setPesan("");
    setErrorMsg("");

    const ext = file.name.split(".").pop();
    const namaFile =
      email.replace(/[^a-zA-Z0-9]/g, "_") + "_" + Date.now() + "." + ext;

    const { error: errUpload } = await supabase.storage
      .from("cv")
      .upload(namaFile, file, { upsert: true });

    if (errUpload) {
      setUploading(false);
      setErrorMsg("Gagal upload CV: " + errUpload.message);
      return;
    }

    const { data: urlData } = supabase.storage.from("cv").getPublicUrl(namaFile);
    const urlCv = urlData.publicUrl;

    const { error: errUpdate } = await supabase
      .from("pelamar")
      .update({ link_cv: urlCv })
      .eq("email", email);

    setUploading(false);

    if (errUpdate) {
      setErrorMsg("CV terunggah, tapi gagal menyimpan link: " + errUpdate.message);
      return;
    }

    setLinkCv(urlCv);
    setPesan("File CV berhasil di-upload dan tersimpan di Profile!");
  }

  function bersihkanSesiPelamar() {
    localStorage.removeItem("pelamar_login");
    localStorage.removeItem("pelamar_nama");
    localStorage.removeItem("pelamar_email");
  }

  function logout() {
    bersihkanSesiPelamar();
    router.replace("/login");
  }

  function pindahKeRekruter() {
    bersihkanSesiPelamar();
    router.push("/login?role=rekruter");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Memuat profile...
      </div>
    );
  }

  const inisial = (nama || "P")
    .split(" ")
    .map((bagian) => bagian[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-24">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <BrandLogo size={32} />
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600 shrink-0" />
            <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Beranda Lowongan</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-5">
        {/* Profile Banner Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-900 text-white font-bold text-2xl flex items-center justify-center ring-4 ring-white shadow-sm shrink-0">
                  {inisial}
                </div>
                <div className="pt-10 sm:pt-0">
                  <h1 className="text-xl font-bold text-slate-900">
                    {nama || "Pelamar"}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Phone className="w-3.5 h-3.5" />
                      {noHp || "-"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" />
                      {email}
                    </span>
                    {pendidikan && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {pendidikan}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="self-start sm:self-auto bg-blue-50 border border-blue-100 px-5 py-2.5 rounded-2xl text-center shrink-0">
                <p className="text-2xl font-bold text-blue-600 leading-tight">
                  {riwayat.length}
                </p>
                <p className="text-xs font-medium text-slate-600">Dilamar</p>
              </div>
            </div>
          </div>
        </section>

        {/* Form Ubah Profil & CV */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6">
          <div className="flex items-center gap-2 mb-1">
            <User className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Ubah Profil &amp; CV</h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Data dan file CV ini otomatis terlampir saat kamu melamar lowongan.
          </p>

          {pesan && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{pesan}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {errorMsg}
            </div>
          )}

          <form onSubmit={simpanProfil} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  No. HP / WhatsApp
                </label>
                <input
                  type="text"
                  required
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pendidikan Terakhir
              </label>
              <input
                type="text"
                value={pendidikan}
                onChange={(e) => setPendidikan(e.target.value)}
                placeholder="Contoh: S1 Sistem Informasi / SMK"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ubah / Upload File CV (PDF / DOC / DOCX)
              </label>
              <label className="flex items-center justify-between gap-3 w-full border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 rounded-xl px-4 py-3 text-sm cursor-pointer transition">
                <span className="inline-flex items-center gap-2 text-slate-600 text-xs sm:text-sm">
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>{uploading ? "Mengunggah file CV..." : "Pilih file CV baru..."}</span>
                </span>
                <span className="text-xs font-semibold text-blue-600">Browse</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={uploadCv}
                  className="hidden"
                />
              </label>

              {linkCv && (
                <a
                  href={linkCv}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline mt-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Lihat CV yang tersimpan saat ini</span>
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 min-w-[180px] bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
              <button
                type="button"
                onClick={() => muatProfil(email)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </form>
        </section>

        {/* Riwayat Lamaran */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Riwayat Lamaran Saya</h2>
          </div>

          {riwayat.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada lowongan yang dilamar.</p>
          ) : (
            <div className="space-y-3">
              {riwayat.map((r) => {
                const st = (r.status_lamaran || "").toLowerCase();
                const badgeClass =
                  st === "diterima"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : st === "ditolak"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : st === "diproses"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-amber-50 text-amber-700 border-amber-200";

                return (
                  <div
                    key={r.id_lamaran}
                    className="border border-slate-200/80 hover:border-slate-300 rounded-xl p-3.5 flex items-center justify-between gap-3 transition"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {r.lowongan?.posisi}
                      </p>
                      <p className="text-xs text-slate-500">
                        {r.lowongan?.perusahaan?.nama_perusahaan}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full border shrink-0 ${badgeClass}`}
                    >
                      {r.status_lamaran}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Footer Akun */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={pindahKeRekruter}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-blue-700 transition cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Beralih ke Akun Rekruter</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:text-rose-700 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </section>
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200">
        <div className="max-w-md mx-auto grid grid-cols-3 h-16">
          <Link
            href="/"
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            <Briefcase className="w-5 h-5" />
            <span>Lowongan</span>
          </Link>

          <Link
            href="/chat"
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
          </Link>

          <Link
            href="/profile"
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-blue-600 transition"
          >
            <User className="w-5 h-5" />
            <span>Saya</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}