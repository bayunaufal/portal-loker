"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MapPin,
  Briefcase,
  Wallet,
  GraduationCap,
  ArrowUpRight,
  MessageSquare,
  User,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import BrandLogo from "../components/BrandLogo";

function formatGajiTampil(nilai: any): string {
  const str = String(nilai || "").trim();
  if (!str) return "Dirahasiakan";
  if (str.toLowerCase().startsWith("rp")) return str;
  const angka = str.replace(/\D/g, "");
  if (!angka) return str;
  return `Rp ${Number(angka).toLocaleString("id-ID")}`;
}

export default function HomePage() {
  const pathname = usePathname();

  const [lowongan, setLowongan] = useState<any[]>([]);
  const [kategoriList, setKategoriList] = useState<any[]>([]);
  const [lokasiList, setLokasiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pelamarNama, setPelamarNama] = useState<string | null>(null);

  const [cari, setCari] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  const [filterLokasi, setFilterLokasi] = useState("");
  const [filterTipeKerja, setFilterTipeKerja] = useState("");

  useEffect(() => {
    const nama = localStorage.getItem("pelamar_nama");
    if (localStorage.getItem("pelamar_login") && nama) {
      setPelamarNama(nama);
    }
    ambilData();
  }, []);

  async function ambilData() {
    setLoading(true);
    const [resLowongan, resKategori, resLokasi] = await Promise.all([
      supabase
        .from("lowongan")
        .select(
          "*, perusahaan (nama_perusahaan, bidang_industri), kategori (nama_kategori), lokasi (nama_kota, provinsi)"
        )
        .order("id_lowongan", { ascending: false }),
      supabase.from("kategori").select("*").order("nama_kategori"),
      supabase.from("lokasi").select("*").order("nama_kota"),
    ]);

    if (resLowongan.data) setLowongan(resLowongan.data);
    if (resKategori.data) setKategoriList(resKategori.data);
    if (resLokasi.data) setLokasiList(resLokasi.data);
    setLoading(false);
  }

  const hasilFilter = lowongan.filter((item) => {
    const q = cari.trim().toLowerCase();
    const cocokCari =
      !q ||
      String(item.posisi || "").toLowerCase().includes(q) ||
      String(item.perusahaan?.nama_perusahaan || "").toLowerCase().includes(q) ||
      String(item.industri || "").toLowerCase().includes(q);

    const cocokKategori =
      !filterKategori || String(item.id_kategori) === filterKategori;
    const cocokLokasi =
      !filterLokasi || String(item.id_lokasi) === filterLokasi;

    const labelTipe =
      item.tipe_kerja ||
      `${item.jenis || ""} - ${item.sistem_kerja || ""}`.trim();
    const cocokTipe =
      !filterTipeKerja ||
      labelTipe.toLowerCase().includes(filterTipeKerja.toLowerCase()) ||
      String(item.jenis || "").toLowerCase() === filterTipeKerja.toLowerCase();

    return cocokCari && cocokKategori && cocokLokasi && cocokTipe;
  });

  const isLowonganAktif = pathname === "/" || pathname.startsWith("/lowongan");
  const isChatAktif = pathname.startsWith("/chat");
  const isSayaAktif =
    pathname.startsWith("/profile") || pathname.startsWith("/profil");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-24">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div>
            <BrandLogo size={36} />
            <p className="text-xs text-slate-500 mt-0.5">
              Portal Lowongan Kerja &amp; Magang Terbuka
            </p>
          </div>

          {pelamarNama ? (
            <span className="text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 px-3.5 py-1.5 rounded-full">
              Halo,{" "}
              <strong className="font-semibold text-slate-900">
                {pelamarNama}
              </strong>
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="border border-blue-600 text-blue-600 hover:bg-blue-50 text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </header>

      <section className="bg-blue-600 text-white py-10 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            Temukan Peluang Kerja &amp; Magang Terbaik
          </h2>
          <p className="text-blue-100 text-sm md:text-base mb-6">
            Saring lowongan terverifikasi berdasarkan bidang, kota, dan sistem kerja.
          </p>

          <div className="bg-white p-4 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-4 gap-3 text-slate-800">
            <input
              type="text"
              placeholder="Cari posisi, industri, atau perusahaan..."
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Kategori</option>
              {kategoriList.map((k) => (
                <option key={k.id_kategori} value={k.id_kategori}>
                  {k.nama_kategori}
                </option>
              ))}
            </select>

            <select
              value={filterLokasi}
              onChange={(e) => setFilterLokasi(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Lokasi</option>
              {lokasiList.map((l) => (
                <option key={l.id_lokasi} value={l.id_lokasi}>
                  {l.nama_kota} ({l.provinsi})
                </option>
              ))}
            </select>

            <select
              value={filterTipeKerja}
              onChange={(e) => setFilterTipeKerja(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Tipe Kerja</option>
              <option value="Full Time - WFO">Full Time - WFO</option>
              <option value="Full Time - WFH">Full Time - WFH</option>
              <option value="Full Time - Hybrid">Full Time - Hybrid</option>
              <option value="Part Time">Part Time</option>
              <option value="Kontrak">Kontrak</option>
              <option value="Magang">Magang</option>
              <option value="Kerja">Kerja</option>
            </select>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">
            Lowongan Tersedia ({hasilFilter.length})
          </h3>
        </div>

        {loading ? (
          <p className="text-slate-500">Memuat data lowongan...</p>
        ) : hasilFilter.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
            Tidak ada lowongan yang sesuai dengan filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {hasilFilter.map((item) => {
              const badgeTipe =
                item.tipe_kerja ||
                [item.jenis, item.sistem_kerja].filter(Boolean).join(" - ") ||
                "Full Time - WFO";

              return (
                <div
                  key={item.id_lowongan}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                        {badgeTipe}
                      </span>
                      <span
                        className={
                          "text-xs font-semibold px-2.5 py-1 rounded-full " +
                          (item.status === "Dibuka"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-600")
                        }
                      >
                        {item.status || "Dibuka"}
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-slate-900">
                      {item.posisi}
                    </h4>
                    <p className="text-sm font-medium text-slate-600 mb-3">
                      {item.perusahaan?.nama_perusahaan || "-"}
                    </p>

                    <div className="text-xs text-slate-500 space-y-1.5 mb-4">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Lokasi: {item.lokasi?.nama_kota || "-"}
                          {item.lokasi?.provinsi ? `, ${item.lokasi.provinsi}` : ""}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Bidang: {item.industri || item.kategori?.nama_kategori || "-"}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Wallet className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Gaji: {formatGajiTampil(item.gaji)}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {item.pendidikan_min || "Min. SMA/SMK"} •{" "}
                          {item.pengalaman || "Fresh Graduate"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <Link
                    href={"/lowongan/" + item.id_lowongan}
                    className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-blue-600 text-white text-sm font-medium py-2.5 px-4 rounded-xl transition"
                  >
                    <span>Lihat Detail &amp; Lamar</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200">
        <div className="max-w-md mx-auto grid grid-cols-3 h-16">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
              isLowonganAktif
                ? "text-blue-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Briefcase className="w-5 h-5" />
            <span>Lowongan</span>
          </Link>

          <Link
            href="/chat"
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
              isChatAktif ? "text-blue-600" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
          </Link>

          <Link
            href="/profile"
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
              isSayaAktif ? "text-blue-600" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <User className="w-5 h-5" />
            <span>Saya</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}