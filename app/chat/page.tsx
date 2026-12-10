"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Send,
  Building2,
  CheckCheck,
  Briefcase,
  MessageSquare,
  User,
  Lock,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function formatJamChat(waktu?: string): string {
  if (!waktu) return "";
  const date = new Date(waktu);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ambilIdChat(row: any): string | number | undefined {
  return row?.id_chat ?? row?.id_pesan ?? row?.id;
}

function ambilIsiPesan(row: any): string {
  return String(
    row?.isi_pesan ?? row?.pesan ?? row?.teks_pesan ?? row?.message ?? ""
  );
}

function ambilWaktuPesan(row: any): string {
  return String(row?.created_at ?? row?.waktu_kirim ?? row?.tanggal ?? "");
}

function adalahPengirimPelamar(pengirim: any): boolean {
  const p = String(pengirim || "").trim().toLowerCase();
  return p === "pelamar" || p === "user" || p === "candidate";
}

export default function PelamarChatPage() {
  const [namaPelamar, setNamaPelamar] = useState("");
  const [emailPelamar, setEmailPelamar] = useState("");
  const [sudahCekSesi, setSudahCekSesi] = useState(false);

  const [lamaranList, setLamaranList] = useState<any[]>([]);
  const [pesanList, setPesanList] = useState<any[]>([]);
  const [selectedLowonganId, setSelectedLowonganId] = useState<string>("");
  const [pesanInput, setPesanInput] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [loading, setLoading] = useState(true);

  const areaPesanRef = useRef<HTMLDivElement | null>(null);

  const sudahLogin = Boolean(namaPelamar.trim() || emailPelamar.trim());

  const muatChatPelamar = useCallback(
    async (nama: string, email: string, tampilkanLoading = false) => {
      const emClean = email.trim().toLowerCase();
      const nmClean = nama.trim().toLowerCase();

      if (!emClean && !nmClean) {
        setLamaranList([]);
        setPesanList([]);
        setSelectedLowonganId("");
        setLoading(false);
        return;
      }

      if (tampilkanLoading) setLoading(true);

      const [resLamaran, resPesan] = await Promise.all([
        supabase
          .from("lamaran")
          .select("*, lowongan(id_lowongan, posisi, perusahaan(nama_perusahaan))")
          .order("id_lamaran", { ascending: false }),
        supabase.from("pesan_chat").select("*"),
      ]);

      const semuaLamaran = resLamaran.data || [];
      const lamaranCocok = semuaLamaran.filter((l: any) => {
        const emRow = String(l.email_pelamar || l.email || "")
          .trim()
          .toLowerCase();
        const nmRow = String(l.nama_pelamar || "").trim().toLowerCase();
        return (emClean && emRow === emClean) || (nmClean && nmRow === nmClean);
      });

      const semuaPesan = (resPesan.data || []).slice().sort((a: any, b: any) => {
        const idA = Number(ambilIdChat(a) ?? 0);
        const idB = Number(ambilIdChat(b) ?? 0);
        if (idA && idB && idA !== idB) return idA - idB;
        return (
          new Date(ambilWaktuPesan(a) || 0).getTime() -
          new Date(ambilWaktuPesan(b) || 0).getTime()
        );
      });

      const pesanCocok = semuaPesan.filter((p: any) => {
        const emP = String(p.email_pelamar || p.email || "")
          .trim()
          .toLowerCase();
        const nmP = String(p.nama_pelamar || "").trim().toLowerCase();
        const cocokEmail = emClean && emP === emClean;
        const cocokNama = nmClean && nmP === nmClean;
        if (cocokEmail || cocokNama) return true;

        const idLow = String(p.id_lowongan ?? "");
        return lamaranCocok.some((l: any) => String(l.id_lowongan ?? "") === idLow);
      });

      setLamaranList(lamaranCocok);
      setPesanList(pesanCocok);

      if (lamaranCocok.length > 0) {
        setSelectedLowonganId(
          (prev) => prev || String(lamaranCocok[0].id_lowongan)
        );
      } else if (pesanCocok.length > 0) {
        setSelectedLowonganId(
          (prev) => prev || String(pesanCocok[0].id_lowongan ?? "umum")
        );
      } else {
        setSelectedLowonganId("");
      }

      if (tampilkanLoading) setLoading(false);
    },
    []
  );

  useEffect(() => {
    const sinkronSesi = () => {
      const nama =
        typeof window !== "undefined"
          ? localStorage.getItem("pelamar_nama") || ""
          : "";
      const email =
        typeof window !== "undefined"
          ? localStorage.getItem("pelamar_email") || ""
          : "";

      setNamaPelamar(nama);
      setEmailPelamar(email);
      setSudahCekSesi(true);

      if (!nama.trim() && !email.trim()) {
        setLamaranList([]);
        setPesanList([]);
        setSelectedLowonganId("");
        setLoading(false);
        return;
      }

      muatChatPelamar(nama, email, true);
    };

    sinkronSesi();
    window.addEventListener("storage", sinkronSesi);

    return () => {
      window.removeEventListener("storage", sinkronSesi);
    };
  }, [muatChatPelamar]);

  useEffect(() => {
    if (!sudahLogin) return;

    const channel = supabase
      .channel("realtime-chat-pelamar")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pesan_chat" },
        () => {
          muatChatPelamar(namaPelamar, emailPelamar, false);
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      muatChatPelamar(namaPelamar, emailPelamar, false);
    }, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [sudahLogin, namaPelamar, emailPelamar, muatChatPelamar]);

  const daftarRoom = (() => {
    if (!sudahLogin) return [];

    const mapRoom = new Map<
      string,
      {
        id_lowongan: any;
        posisi: string;
        perusahaan: string;
        lamaranTerkait: any;
        pesanTerakhir: string;
      }
    >();

    for (const l of lamaranList) {
      const keyL = String(l.id_lowongan ?? "");
      if (keyL && !mapRoom.has(keyL)) {
        mapRoom.set(keyL, {
          id_lowongan: l.id_lowongan,
          posisi: l.lowongan?.posisi || "Lowongan",
          perusahaan: l.lowongan?.perusahaan?.nama_perusahaan || "Perusahaan",
          lamaranTerkait: l,
          pesanTerakhir: "",
        });
      }
    }

    for (const p of pesanList) {
      const keyL = String(p.id_lowongan ?? "umum");
      const teks = ambilIsiPesan(p);
      if (!mapRoom.has(keyL)) {
        mapRoom.set(keyL, {
          id_lowongan: p.id_lowongan ?? null,
          posisi: "Percakapan",
          perusahaan: "HRD Perusahaan",
          lamaranTerkait: null,
          pesanTerakhir: teks,
        });
      } else {
        const item = mapRoom.get(keyL)!;
        if (teks) item.pesanTerakhir = teks;
      }
    }

    return Array.from(mapRoom.values());
  })();

  const roomAktif =
    daftarRoom.find(
      (r) => String(r.id_lowongan ?? "umum") === selectedLowonganId
    ) ||
    daftarRoom[0] ||
    null;

  const pesanRoomAktif = (() => {
    if (!sudahLogin || !roomAktif) return [];

    const keyAktif = String(roomAktif.id_lowongan ?? "umum");
    const dariDB = pesanList.filter((p) => {
      const keyP = String(p.id_lowongan ?? "umum");
      return keyP === keyAktif;
    });

    const l = roomAktif.lamaranTerkait;
    const pembukaOtomatis = l
      ? {
          id_chat: `auto-${roomAktif.id_lowongan}`,
          pengirim: "pelamar",
          isi_pesan: [
            `Halo HRD ${roomAktif.perusahaan}, saya ${
              l.nama_pelamar || namaPelamar || "Pelamar"
            } baru saja mengirimkan lamaran untuk posisi ${roomAktif.posisi}.`,
            l.pendidikan ? `Pendidikan: ${l.pendidikan}` : null,
            l.cv_url ? `Link CV: ${l.cv_url}` : null,
            l.catatan ? `Catatan: ${l.catatan}` : null,
          ]
            .filter(Boolean)
            .join("\n"),
          created_at: l.created_at || "",
        }
      : null;

    if (dariDB.length === 0) {
      return pembukaOtomatis ? [pembukaOtomatis] : [];
    }

    const sudahAdaPembuka = dariDB.some((m) =>
      ambilIsiPesan(m).includes("baru saja mengirimkan lamaran untuk posisi")
    );
    return !sudahAdaPembuka && pembukaOtomatis
      ? [pembukaOtomatis, ...dariDB]
      : dariDB;
  })();

  useEffect(() => {
    if (areaPesanRef.current) {
      areaPesanRef.current.scrollTop = areaPesanRef.current.scrollHeight;
    }
  }, [pesanRoomAktif.length, selectedLowonganId]);

  async function handleKirimPesan(e: React.FormEvent) {
    e.preventDefault();
    if (!sudahLogin || !roomAktif || !pesanInput.trim() || mengirim) return;

    const teksKirim = pesanInput.trim();
    const pengirimNama =
      String(
        roomAktif.lamaranTerkait?.nama_pelamar || namaPelamar || "Pelamar"
      ).trim() || "Pelamar";
    const kandidatEmail =
      roomAktif.lamaranTerkait?.email_pelamar ||
      roomAktif.lamaranTerkait?.email ||
      emailPelamar ||
      "";
    const pengirimEmail = String(kandidatEmail).trim() || null;

    setMengirim(true);

    const { data, error } = await supabase
      .from("pesan_chat")
      .insert([
        {
          id_lowongan: roomAktif.id_lowongan,
          nama_pelamar: pengirimNama,
          email_pelamar: pengirimEmail,
          pengirim: "pelamar",
          isi_pesan: teksKirim,
        },
      ])
      .select();

    setMengirim(false);

    if (error) {
      alert("Gagal menyimpan pesan ke database: " + error.message);
      return;
    }

    setPesanInput("");
    if (data && data.length > 0) {
      setPesanList((prev) => [...prev, ...data]);
    }
    await muatChatPelamar(namaPelamar, emailPelamar, false);
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-24">
      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Chat HRD
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Percakapan langsung dengan HRD perusahaan terkait lamaranmu.
          </p>
        </div>

        {!sudahCekSesi ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Memeriksa sesi login...
          </div>
        ) : !sudahLogin ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Kamu belum masuk akun
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Silakan masuk terlebih dahulu melalui halaman utama atau menu
                Saya untuk melihat riwayat dan mengirim chat ke HRD.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/"
                className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
              >
                Kembali ke Lowongan
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
              >
                Buka Menu Saya
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Memuat percakapan...
          </div>
        ) : daftarRoom.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Belum ada percakapan lamaran untuk akun ini. Silakan lamar posisi
            terlebih dahulu.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs min-h-[540px]">
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 bg-white flex flex-col">
              <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daftar Chat ({daftarRoom.length})
                </p>
              </div>
              <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
                {daftarRoom.map((room) => {
                  const keyRoom = String(room.id_lowongan ?? "umum");
                  const aktif =
                    String(roomAktif?.id_lowongan ?? "umum") === keyRoom;
                  return (
                    <button
                      key={keyRoom}
                      type="button"
                      onClick={() => setSelectedLowonganId(keyRoom)}
                      className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition cursor-pointer ${
                        aktif ? "bg-blue-50/90" : "hover:bg-slate-50"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          aktif
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {room.posisi}
                        </p>
                        <p className="text-xs font-medium text-blue-700 truncate">
                          {room.perusahaan}
                        </p>
                        {room.pesanTerakhir && (
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {room.pesanTerakhir}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {roomAktif && (
              <div className="md:col-span-8 flex flex-col justify-between bg-[#efeae2]/50">
                <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      HRD {roomAktif.perusahaan}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Posisi: {roomAktif.posisi} • Online
                    </p>
                  </div>
                </div>

                <div
                  ref={areaPesanRef}
                  className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[390px]"
                >
                  {pesanRoomAktif.map((msg, idx) => {
                    const dariPelamar = adalahPengirimPelamar(msg.pengirim);
                    const teksTampil = ambilIsiPesan(msg);
                    return (
                      <div
                        key={ambilIdChat(msg) ?? `msg-${idx}`}
                        className={`flex ${
                          dariPelamar ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[78%] px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-line ${
                            dariPelamar
                              ? "bg-blue-600 text-white rounded-2xl rounded-tr-xs"
                              : "bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-tl-xs"
                          }`}
                        >
                          {!dariPelamar && (
                            <p className="text-[11px] font-bold text-blue-700 mb-1">
                              HRD {roomAktif.perusahaan}
                            </p>
                          )}
                          <p className="leading-relaxed">{teksTampil}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              dariPelamar ? "text-blue-100" : "text-slate-400"
                            }`}
                          >
                            <span>{formatJamChat(ambilWaktuPesan(msg))}</span>
                            {dariPelamar && <CheckCheck className="w-3.5 h-3.5" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleKirimPesan}
                  className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={pesanInput}
                    onChange={(e) => setPesanInput(e.target.value)}
                    placeholder="Ketik pesan ke HRD..."
                    className="flex-1 bg-slate-100 focus:bg-white border border-slate-200 focus:border-blue-500 focus:outline-none rounded-full px-4 py-2.5 text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={mengirim || !pesanInput.trim()}
                    className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Kirim</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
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
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-blue-600 transition"
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
          </Link>

          <Link
            href="/profile"
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            <User className="w-5 h-5" />
            <span>Saya</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}