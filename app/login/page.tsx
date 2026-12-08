"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Mail,
  Lock,
  UserCheck,
  ShieldCheck,
  Eye,
  EyeOff,
  LogIn,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import BrandLogo from "../../components/BrandLogo";

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<"pelamar" | "rekruter">("pelamar");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setIdentifier("");
    setPassword("");
    setErrorMsg("");

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("role") === "rekruter") {
        setRole("rekruter");
      }
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const cleanId = identifier.trim().toLowerCase();
      const cleanPass = password.trim();

      if (!cleanPass) {
        setErrorMsg("Password wajib diisi.");
        setLoading(false);
        return;
      }

      if (role === "pelamar") {
        const { data, error } = await supabase
          .from("pelamar")
          .select("*")
          .eq("password", cleanPass);

        if (error) {
          setErrorMsg("Gagal memeriksa akun pelamar: " + error.message);
          setLoading(false);
          return;
        }

        const pelamarCocok = (data || []).find(
          (item: any) => String(item.email || "").trim().toLowerCase() === cleanId
        );

        if (!pelamarCocok) {
          setErrorMsg("Email atau password pelamar tidak valid.");
          setLoading(false);
          return;
        }

        localStorage.setItem("pelamar_login", "true");
        localStorage.setItem("pelamar_nama", pelamarCocok.nama_lengkap || "Pelamar");
        localStorage.setItem("pelamar_email", pelamarCocok.email);
        router.push("/");
        return;
      }

      // 1. Cek akun khusus Super Admin (pengelola web TemuKarir)
      const { data: superAdmins, error: errSuper } = await supabase
        .from("super_admin")
        .select("*")
        .eq("password", cleanPass);

      if (!errSuper && superAdmins && superAdmins.length > 0) {
        const superCocok = superAdmins.find((item: any) => {
          const u = String(item.username || "").trim().toLowerCase();
          const em = String(item.email || "").trim().toLowerCase();
          return u === cleanId || em === cleanId;
        });

        if (superCocok) {
          localStorage.setItem("admin_login", "true");
          localStorage.setItem("admin_role", "super_admin");
          localStorage.removeItem("admin_perusahaan_id");
          localStorage.setItem("admin_nama", superCocok.nama || "Super Admin");
          router.push("/superadmin");
          return;
        }
      }

      // 2. Cek akun Rekruter di tabel perusahaan
      const { data: perusahaanList, error: errPerusahaan } = await supabase
        .from("perusahaan")
        .select("*");

      if (errPerusahaan) {
        setErrorMsg("Gagal memeriksa akun rekruter: " + errPerusahaan.message);
        setLoading(false);
        return;
      }

      const rekruterCocok = (perusahaanList || []).find((item: any) => {
        const u = String(item.username || "").trim().toLowerCase();
        const em = String(item.email || "").trim().toLowerCase();
        const passDB = item.password ?? item.kata_sandi ?? item.pass ?? "";
        const cocokAkun = u === cleanId || em === cleanId;
        if (!cocokAkun) return false;
        return passDB ? String(passDB).trim() === cleanPass : true;
      });

      if (!rekruterCocok) {
        setErrorMsg("Username/email atau password rekruter/admin tidak valid.");
        setLoading(false);
        return;
      }

      localStorage.setItem("admin_login", "true");
      localStorage.setItem("admin_role", "rekruter");
      localStorage.setItem("admin_perusahaan_id", String(rekruterCocok.id_perusahaan));
      localStorage.setItem(
        "admin_nama",
        rekruterCocok.nama_rekruter || rekruterCocok.nama_perusahaan || "Rekruter"
      );
      router.push("/admin");
    } catch {
      setErrorMsg("Terjadi kesalahan saat masuk. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-100 text-slate-800 flex flex-col">
      <header className="w-full bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <BrandLogo size={34} />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500" />

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 mb-3">
                {role === "pelamar" ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Akses Pencari Kerja</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Akses Rekruter &amp; Super Admin</span>
                  </>
                )}
              </span>

              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Masuk ke TemuKarir
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Pilih jenis akun terlebih dahulu sebelum masuk.
              </p>
            </div>

            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setRole("pelamar");
                  setErrorMsg("");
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
                }}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  role === "rekruter"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Rekruter / Admin
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {role === "pelamar"
                    ? "Email Pelamar"
                    : "Username atau Email Rekruter / Super Admin"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={role === "pelamar" ? "email" : "text"}
                    required
                    autoComplete="off"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={role === "pelamar" ? "nama@email.com" : "username atau email"}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                    aria-label="Toggle password visibility"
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
                <LogIn className="w-4 h-4" />
                <span>
                  {loading
                    ? "Memproses..."
                    : role === "pelamar"
                    ? "Masuk sebagai Pelamar"
                    : "Masuk sebagai Rekruter / Admin"}
                </span>
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 text-center space-y-2">
              <p className="text-xs sm:text-sm text-slate-600">
                Belum punya akun?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Daftar di sini
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}