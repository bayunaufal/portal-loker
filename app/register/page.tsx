"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Mail,
  Phone,
  Lock,
  Building2,
  MapPin,
  Briefcase,
  Users,
  Eye,
  EyeOff,
  ArrowLeft,
  UserPlus,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import BrandLogo from "../../components/BrandLogo";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"pelamar" | "rekruter">("pelamar");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // State Pelamar
  const [namaLengkap, setNamaLengkap] = useState("");
  const [emailPelamar, setEmailPelamar] = useState("");
  const [noHp, setNoHp] = useState("");
  const [passwordPelamar, setPasswordPelamar] = useState("");

  // State Rekruter / Perusahaan
  const [namaPerusahaan, setNamaPerusahaan] = useState("");
  const [namaBrand, setNamaBrand] = useState("");
  const [industri, setIndustri] = useState("");
  const [ukuranPerusahaan, setUkuranPerusahaan] = useState("11 - 50 karyawan");
  const [alamatKerja, setAlamatKerja] = useState("");
  const [emailPerusahaan, setEmailPerusahaan] = useState("");
  const [namaRekruter, setNamaRekruter] = useState("");
  const [usernameLogin, setUsernameLogin] = useState("");
  const [passwordPerusahaan, setPasswordPerusahaan] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      if (role === "pelamar") {
        const { error } = await supabase.from("pelamar").insert([
          {
            nama_lengkap: namaLengkap.trim(),
            email: emailPelamar.trim(),
            no_hp: noHp.trim(),
            password: passwordPelamar,
          },
        ]);

        if (error) {
          setErrorMsg("Gagal mendaftar pelamar: " + error.message);
          setLoading(false);
          return;
        }

        setSuccessMsg("Akun pelamar berhasil dibuat! Mengarahkan ke halaman masuk...");
        setTimeout(() => router.push("/login"), 1200);
      } else {
        const { error } = await supabase.from("perusahaan").insert([
          {
            nama_perusahaan: namaPerusahaan.trim(),
            nama_brand: namaBrand.trim() || namaPerusahaan.trim(),
            bidang_industri: industri.trim(),
            ukuran_perusahaan: ukuranPerusahaan,
            alamat: alamatKerja.trim(),
            email: emailPerusahaan.trim(),
            nama_rekruter: namaRekruter.trim(),
            username: usernameLogin.trim(),
            password: passwordPerusahaan,
          },
        ]);

        if (error) {
          setErrorMsg("Gagal mendaftar perusahaan: " + error.message);
          setLoading(false);
          return;
        }

        setSuccessMsg("Akun perusahaan berhasil dibuat! Mengarahkan ke halaman masuk...");
        setTimeout(() => router.push("/login?role=rekruter"), 1200);
      }
    } catch {
      setErrorMsg("Terjadi kesalahan saat pendaftaran.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-100 text-slate-800 flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <BrandLogo size={34} />
        </div>
      </header>

      {/* Form Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500" />

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Daftar Akun TemuKarir
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Pilih jenis akun yang ingin kamu buat.
              </p>
            </div>

            {/* Role Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setRole("pelamar");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  role === "pelamar"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pelamar
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("rekruter");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  role === "rekruter"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Rekruter / Perusahaan
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium">
                {successMsg}
              </div>
            )}

            {role === "pelamar" ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={namaLengkap}
                      onChange={(e) => setNamaLengkap(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={emailPelamar}
                      onChange={(e) => setEmailPelamar(e.target.value)}
                      placeholder="email@gmail.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    No. HP / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={noHp}
                      onChange={(e) => setNoHp(e.target.value)}
                      placeholder="081234567890"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={passwordPelamar}
                      onChange={(e) => setPasswordPelamar(e.target.value)}
                      placeholder="Buat password"
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-xl text-sm shadow-xs transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? "Mendaftarkan..." : "Daftar sebagai Pelamar"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-100 text-xs text-blue-800 font-medium">
                  Lengkapi profil perusahaan Anda untuk memulai pasang loker.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Perusahaan *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={namaPerusahaan}
                      onChange={(e) => setNamaPerusahaan(e.target.value)}
                      placeholder="Contoh: PT Nama Perusahaan / CV Nama Perusahaan"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Brand
                  </label>
                  <input
                    type="text"
                    value={namaBrand}
                    onChange={(e) => setNamaBrand(e.target.value)}
                    placeholder="Kandidat akan melihat nama ini di lowongan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Industri *
                    </label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={industri}
                        onChange={(e) => setIndustri(e.target.value)}
                        placeholder="Contoh: Teknologi / Retail"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Ukuran Perusahaan *
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <select
                        value={ukuranPerusahaan}
                        onChange={(e) => setUkuranPerusahaan(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-blue-600 focus:outline-none"
                      >
                        <option value="1 - 10 karyawan">1 - 10 karyawan</option>
                        <option value="11 - 50 karyawan">11 - 50 karyawan</option>
                        <option value="51 - 200 karyawan">51 - 200 karyawan</option>
                        <option value="200+ karyawan">200+ karyawan</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Alamat Kerja *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <textarea
                      rows={2}
                      required
                      value={alamatKerja}
                      onChange={(e) => setAlamatKerja(e.target.value)}
                      placeholder="Alamat lengkap (gedung, jalan, kelurahan, kota)"
                      className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email HRD / Perusahaan *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={emailPerusahaan}
                      onChange={(e) => setEmailPerusahaan(e.target.value)}
                      placeholder="hrd@perusahaan.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nama Rekruter *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaRekruter}
                      onChange={(e) => setNamaRekruter(e.target.value)}
                      placeholder="Nama HRD"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Username Login *
                    </label>
                    <input
                      type="text"
                      required
                      value={usernameLogin}
                      onChange={(e) => setUsernameLogin(e.target.value)}
                      placeholder="Contoh: hrd_perusahaan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={passwordPerusahaan}
                      onChange={(e) => setPasswordPerusahaan(e.target.value)}
                      placeholder="Buat password"
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-xl text-sm shadow-xs transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? "Memproses..." : "Buat Perusahaan Baru & Daftar"}</span>
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-slate-100 text-center">
              <p className="text-xs sm:text-sm text-slate-600">
                Sudah punya akun?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Masuk di sini
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}