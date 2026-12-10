"use client";

import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Building2,
  MapPin,
  Wallet,
  Briefcase,
  GraduationCap,
  X,
  Send,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import BrandLogo from "../../../components/BrandLogo";

function formatGajiTampil(nilai: any): string {
  const str = String(nilai || "").trim();
  if (!str) return "Dirahasiakan";
  if (str.toLowerCase().startsWith("rp")) return str;
  const angka = str.replace(/\D/g, "");
  if (!angka) return str;
  return `Rp ${Number(angka).toLocaleString("id-ID")}`;
}

function HalamanMemuat() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <BrandLogo size={34} />
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 pt-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Memuat detail lowongan...
        </div>
      </main>
    </div>
  );
}

function DetailLowonganContent() {
  const params = useParams();
  const router = useRouter();
  const idLowongan = Number(params?.id);

  const [lowongan, setLowongan] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [sudahMelamar, setSudahMelamar] = useState(false);
  const [sudahLogin, setSudahLogin] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [suksesMsg, setSuksesMsg] = useState("");

  const [formLamar, setFormLamar] = useState({
    nama_pelamar: "",
    email_pelamar: "",
    no_hp: "",
    pendidikan: "SMK",
    cv_url: "",
    catatan: "",
  });

  useEffect(() => {
    const nama =
      typeof window !== "undefined"
        ? localStorage.getItem("pelamar_nama") || ""
        : "";
    const email =
      typeof window !== "undefined"
        ? localStorage.getItem("pelamar_email") || ""
        : "";

    const loggedIn = Boolean(nama.trim() || email.trim());
    setSudahLogin(loggedIn);

    setFormLamar((prev) => ({
      ...prev,
      nama_pelamar: nama,
      email_pelamar: email,
    }));

    if (!loggedIn) {
      setSudahMelamar(false);
    }

    if (idLowongan) {
      muatDetailDanStatusLamaran(nama, email, loggedIn);
    }
  }, [idLowongan]);

  async function cekApakahSudahMelamar(
    nama: string,
    email: string,
    loggedIn: boolean
  ) {
    if (!loggedIn || !idLowongan) return false;
    const emClean = email.trim().toLowerCase();
    const nmClean = nama.trim().toLowerCase();
    if (!emClean && !nmClean) return false;

    const { data, error } = await supabase
      .from("lamaran")
      .select("*")
      .eq("id_lowongan", idLowongan);

    if (error || !data) return false;

    return data.some((row: any) => {
      const emRow = String(row.email_pelamar || row.email || "")
        .trim()
        .toLowerCase();
      const nmRow = String(row.nama_pelamar || "").trim().toLowerCase();
      return (emClean && emRow === emClean) || (nmClean && nmRow === nmClean);
    });
  }

  async function muatDetailDanStatusLamaran(
    nama: string,
    email: string,
    loggedIn: boolean
  ) {
    setLoading(true);
    const [resLowongan, isApplied] = await Promise.all([
      supabase
        .from("lowongan")
        .select(
          "*, perusahaan(nama_perusahaan, bidang_industri, alamat), kategori(nama_kategori), lokasi(nama_kota, provinsi)"
        )
        .eq("id_lowongan", idLowongan)
        .single(),
      loggedIn
        ? cekApakahSudahMelamar(nama, email, true)
        : Promise.resolve(false),
    ]);

    if (!resLowongan.error && resLowongan.data) {
      setLowongan(resLowongan.data);
    }
    setSudahMelamar(loggedIn ? isApplied : false);
    setLoading(false);
  }

  function handleKlikLamarSekarang() {
    const namaAktif =
      typeof window !== "undefined"
        ? localStorage.getItem("pelamar_nama") || ""
        : "";
    const emailAktif =
      typeof window !== "undefined"
        ? localStorage.getItem("pelamar_email") || ""
        : "";

    const loggedIn = Boolean(namaAktif.trim() || emailAktif.trim());
    setSudahLogin(loggedIn);

    if (!loggedIn) {
      setSudahMelamar(false);
      router.push("/profile");
      return;
    }

    setSuksesMsg("");
    setOpenModal(true);
  }

  async function handleKirimLamaran(e: React.FormEvent) {
    e.preventDefault();
    if (!lowongan) return;

    const namaClean = formLamar.nama_pelamar.trim();
    const emailClean = formLamar.email_pelamar.trim();
    const hpClean = formLamar.no_hp.trim();
    const pendClean = formLamar.pendidikan.trim();
    const cvClean = formLamar.cv_url.trim();
    const catatanClean = formLamar.catatan.trim();

    if (!namaClean && !emailClean) {
      router.push("/profile");
      return;
    }

    setSubmitting(true);

    // Cek ulang langsung ke database agar tidak bisa melamar 2x pada lowongan yang sama
    const doubleApply = await cekApakahSudahMelamar(namaClean, emailClean, true);
    if (doubleApply) {
      setSudahMelamar(true);
      setSubmitting(false);
      alert("Kamu sudah melamar posisi ini sebelumnya. Tidak bisa melamar lagi.");
      return;
    }

    const namaPerusahaan = lowongan.perusahaan?.nama_perusahaan || "Perusahaan";
    const posisi = lowongan.posisi || "Posisi";

    const { error: errLamaran } = await supabase.from("lamaran").insert([
      {
        id_lowongan: lowongan.id_lowongan,
        nama_pelamar: namaClean,
        email_pelamar: emailClean,
        no_hp: hpClean,
        pendidikan: pendClean,
        cv_url: cvClean || null,
        catatan: catatanClean || null,
        status_lamaran: "Menunggu",
      },
    ]);

    if (errLamaran) {
      setSubmitting(false);
      alert("Gagal mengirim lamaran: " + errLamaran.message);
      return;
    }

    const pesanOtomatis = [
      `Halo HRD ${namaPerusahaan}, saya ${namaClean} baru saja mengirimkan lamaran untuk posisi ${posisi}.`,
      `Email: ${emailClean} | No. HP: ${hpClean}`,
      pendClean ? `Pendidikan Terakhir: ${pendClean}` : null,
      cvClean ? `Link CV: ${cvClean}` : null,
      catatanClean ? `Catatan: ${catatanClean}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const { error: errChat } = await supabase.from("pesan_chat").insert([
      {
        id_lowongan: lowongan.id_lowongan,
        nama_pelamar: namaClean,
        email_pelamar: emailClean,
        pengirim: "pelamar",
        isi_pesan: pesanOtomatis,
      },
    ]);

    setSubmitting(false);

    if (errChat) {
      alert(
        "Lamaran tersimpan, tapi pesan chat otomatis gagal: " + errChat.message
      );
      return;
    }

    if (typeof window !== "undefined") {
      localStorage.setItem("pelamar_nama", namaClean);
      localStorage.setItem("pelamar_email", emailClean);
    }

    setSudahLogin(true);
    setSudahMelamar(true);
    setSuksesMsg(
      `Lamaran untuk posisi ${posisi} terkirim. Pesan otomatis sudah masuk ke Chat HRD.`
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <BrandLogo size={34} />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Lowongan</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Memuat detail lowongan...
          </div>
        ) : !lowongan ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Lowongan tidak ditemukan.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1.5">
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700">
                  {lowongan.tipe_kerja ||
                    [lowongan.jenis, lowongan.sistem_kerja]
                      .filter(Boolean)
                      .join(" - ") ||
                    "Full Time - WFO"}
                </span>
                <h1 className="text-2xl font-bold text-slate-900">
                  {lowongan.posisi}
                </h1>
                <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <span>{lowongan.perusahaan?.nama_perusahaan || "-"}</span>
                </p>
              </div>

              {sudahLogin && sudahMelamar ? (
                <button
                  type="button"
                  disabled
                  className="bg-slate-200 text-slate-600 text-sm font-semibold px-5 py-3 rounded-xl cursor-not-allowed shrink-0"
                >
                  Sudah Dilamar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleKlikLamarSekarang}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-3 rounded-xl transition cursor-pointer shrink-0"
                >
                  {sudahLogin ? "Lamar Sekarang" : "Masuk untuk Melamar"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>
                  Lokasi: {lowongan.lokasi?.nama_kota || "-"}
                  {lowongan.lokasi?.provinsi ? `, ${lowongan.lokasi.provinsi}` : ""}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
                <Wallet className="w-4 h-4 text-slate-400" />
                <span>Gaji: {formatGajiTampil(lowongan.gaji)}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span>
                  Industri: {lowongan.industri || lowongan.kategori?.nama_kategori || "-"}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
                <GraduationCap className="w-4 h-4 text-slate-400" />
                <span>
                  {lowongan.pendidikan_min || "Min. SMA/SMK"} •{" "}
                  {lowongan.pengalaman || "Fresh Graduate"}
                </span>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <div>
                <h2 className="font-bold text-slate-900 mb-1">Deskripsi Pekerjaan</h2>
                <p className="whitespace-pre-line text-slate-600">
                  {lowongan.deskripsi || "-"}
                </p>
              </div>
              <div>
                <h2 className="font-bold text-slate-900 mb-1">Kualifikasi</h2>
                <p className="whitespace-pre-line text-slate-600">
                  {lowongan.kualifikasi || "-"}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {openModal && lowongan && !sudahMelamar && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">
                  Lamar Posisi {lowongan.posisi}
                </h2>
                <p className="text-xs text-slate-300">
                  {lowongan.perusahaan?.nama_perusahaan || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {suksesMsg ? (
              <div className="p-6 space-y-4 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-800">{suksesMsg}</p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => router.push("/chat")}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    Buka Chat HRD
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenModal(false)}
                    className="border border-slate-300 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleKirimLamaran}
                className="p-6 space-y-3.5 max-h-[82vh] overflow-y-auto"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={formLamar.nama_pelamar}
                    onChange={(e) =>
                      setFormLamar({ ...formLamar, nama_pelamar: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={formLamar.email_pelamar}
                      onChange={(e) =>
                        setFormLamar({ ...formLamar, email_pelamar: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      No. HP / WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={formLamar.no_hp}
                      onChange={(e) =>
                        setFormLamar({ ...formLamar, no_hp: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pendidikan Terakhir
                    </label>
                    <input
                      type="text"
                      required
                      value={formLamar.pendidikan}
                      onChange={(e) =>
                        setFormLamar({ ...formLamar, pendidikan: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Link CV
                    </label>
                    <input
                      type="text"
                      value={formLamar.cv_url}
                      onChange={(e) =>
                        setFormLamar({ ...formLamar, cv_url: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Singkat untuk HRD (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={formLamar.catatan}
                    onChange={(e) =>
                      setFormLamar({ ...formLamar, catatan: e.target.value })
                    }
                    placeholder="Ceritakan singkat kesiapan atau pengalamanmu..."
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-xl text-sm transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? "Mengirim..." : "Kirim Lamaran"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DetailLowonganPage() {
  return (
    <Suspense fallback={<HalamanMemuat />}>
      <DetailLowonganContent />
    </Suspense>
  );
};