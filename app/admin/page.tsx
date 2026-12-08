"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  FileText,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  X,
  Send,
  User,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Award,
  ExternalLink,
  CheckCheck,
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
  "Min. SMA/SMK",
  "Min. D1/D2/D3",
  "Min. S1",
  "Min. S2",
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

function formatRupiah(nilai: string | number): string {
  const angka = String(nilai || "").replace(/\D/g, "");
  if (!angka) return "";
  return `Rp ${Number(angka).toLocaleString("id-ID")}`;
}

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

function adalahPengirimRekruter(pengirim: any): boolean {
  const p = String(pengirim || "").trim().toLowerCase();
  return p === "rekruter" || p === "hrd" || p === "admin";
}

function ambilNilaiPertama(obj: any, keys: string[]): string {
  if (!obj || typeof obj !== "object") return "";
  for (const k of keys) {
    const val = obj[k];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function urutkanPesan(rows: any[]): any[] {
  const mapUnik = new Map<string, any>();
  rows.forEach((item, idx) => {
    const rawId = ambilIdChat(item);
    const key =
      rawId !== undefined && rawId !== null && String(rawId).trim() !== ""
        ? `id-${String(rawId)}`
        : `idx-${idx}-${ambilWaktuPesan(item)}-${ambilIsiPesan(item).slice(0, 20)}`;
    mapUnik.set(key, item);
  });

  return Array.from(mapUnik.values()).sort((a: any, b: any) => {
    const idA = Number(ambilIdChat(a) ?? 0);
    const idB = Number(ambilIdChat(b) ?? 0);
    if (idA && idB && idA !== idB) return idA - idB;
    return (
      new Date(ambilWaktuPesan(a) || 0).getTime() -
      new Date(ambilWaktuPesan(b) || 0).getTime()
    );
  });
}

function buatPesanStatusLamaran(
  statusBaru: string,
  namaPelamar: string,
  posisi: string,
  namaPerusahaan: string
): string | null {
  const normalized = statusBaru.trim().toLowerCase();
  const namaClean = namaPelamar.trim() || "Pelamar";
  const posisiClean = posisi.trim() || "posisi yang dilamar";
  const perusahaanClean = namaPerusahaan.trim() || "perusahaan";

  if (normalized === "diterima") {
    return `[Update Lamaran: DITERIMA] Halo ${namaClean}, selamat! Lamaran Anda untuk posisi ${posisiClean} di ${perusahaanClean} telah DITERIMA. Tim rekrutmen kami akan segera menghubungi Anda untuk tahap berikutnya.`;
  }

  if (normalized === "ditolak") {
    return `[Update Lamaran: DITOLAK] Halo ${namaClean}, terima kasih telah melamar posisi ${posisiClean} di ${perusahaanClean}. Setelah melalui proses seleksi, saat ini lamaran Anda belum dapat kami lanjutkan (DITOLAK). Semoga sukses pada kesempatan berikutnya.`;
  }

  return null;
}

export default function RekruterAdminPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [perusahaanId, setPerusahaanId] = useState<number>(0);
  const [adminNama, setAdminNama] = useState("Rekruter");

  const [tab, setTab] = useState<"lowongan" | "lamaran" | "chat">("lowongan");
  const [loading, setLoading] = useState(true);

  const [lowonganList, setLowonganList] = useState<any[]>([]);
  const [lamaranList, setLamaranList] = useState<any[]>([]);
  const [chatList, setChatList] = useState<any[]>([]);
  const [profilPelamarMap, setProfilPelamarMap] = useState<Record<string, any>>({});
  const [kategoriList, setKategoriList] = useState<any[]>([]);
  const [lokasiList, setLokasiList] = useState<any[]>([]);

  const [selectedPelamarKey, setSelectedPelamarKey] = useState<string>("");
  const [pesanBaru, setPesanBaru] = useState<string>("");
  const [mengirimPesan, setMengirimPesan] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [editingLowonganId, setEditingLowonganId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formLowongan, setFormLowongan] = useState(FORM_LOWONGAN_KOSONG);

  const areaPesanRef = useRef<HTMLDivElement | null>(null);
  const sedangMemuatRef = useRef(false);
  const selectedKeyRef = useRef<string>("");

  useEffect(() => {
    selectedKeyRef.current = selectedPelamarKey;
  }, [selectedPelamarKey]);

  useEffect(() => {
    const isLogin = localStorage.getItem("admin_login");
    const role = localStorage.getItem("admin_role");
    const idPers = Number(localStorage.getItem("admin_perusahaan_id") || 0);

    if (!isLogin) {
      router.push("/login?role=rekruter");
      return;
    }

    if (role === "super_admin") {
      router.push("/superadmin");
      return;
    }

    if (!idPers) {
      router.push("/login?role=rekruter");
      return;
    }

    setPerusahaanId(idPers);
    setAdminNama(localStorage.getItem("admin_nama") || "Rekruter");
    setAuthorized(true);
    muatDataPerusahaan(idPers, true);
  }, [router]);

  useEffect(() => {
    if (!perusahaanId) return;

    const channel = supabase
      .channel("realtime-chat-rekruter")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pesan_chat" },
        () => {
          muatDataPerusahaan(perusahaanId, false);
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      muatDataPerusahaan(perusahaanId, false);
    }, 4000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [perusahaanId]);

  async function muatDataPerusahaan(idPers: number, tampilkanLoading = false) {
    if (sedangMemuatRef.current) return;
    sedangMemuatRef.current = true;

    if (tampilkanLoading) setLoading(true);

    try {
      const [resLowongan, resKategori, resLokasi, resSemuaPelamar, resSemuaChat] =
        await Promise.all([
          supabase
            .from("lowongan")
            .select(
              "*, perusahaan(nama_perusahaan), kategori(nama_kategori), lokasi(nama_kota)"
            )
            .eq("id_perusahaan", idPers)
            .order("id_lowongan", { ascending: false }),
          supabase.from("kategori").select("*"),
          supabase.from("lokasi").select("*"),
          supabase.from("pelamar").select("*"),
          supabase.from("pesan_chat").select("*"),
        ]);

      const daftarLowongan = resLowongan.data || [];
      const lowonganIdsSet = new Set(
        daftarLowongan.map((l: any) => String(l.id_lowongan))
      );

      if (resSemuaPelamar.data && resSemuaPelamar.data.length > 0) {
        const mapProfil: Record<string, any> = {};
        for (const p of resSemuaPelamar.data) {
          const em = String(p.email || "").trim().toLowerCase();
          const nm = String(p.nama_lengkap || p.nama || "").trim().toLowerCase();
          if (em) mapProfil[em] = p;
          if (nm) mapProfil[nm] = p;
        }
        setProfilPelamarMap(mapProfil);
      }

      setLowonganList(daftarLowongan);
      setKategoriList(resKategori.data || []);
      setLokasiList(resLokasi.data || []);

      if (Array.isArray(resSemuaChat.data)) {
        const chatPerusahaan = resSemuaChat.data.filter((c: any) => {
          if (c.id_lowongan === null || c.id_lowongan === undefined) return true;
          return lowonganIdsSet.has(String(c.id_lowongan));
        });

        setChatList((prev) => {
          if (chatPerusahaan.length === 0 && prev.length > 0) {
            return prev;
          }
          return urutkanPesan(chatPerusahaan);
        });
      }

      if (daftarLowongan.length > 0) {
        const ids = daftarLowongan.map((l: any) => l.id_lowongan);
        const resLamaran = await supabase
          .from("lamaran")
          .select("*, lowongan(posisi, perusahaan(nama_perusahaan))")
          .in("id_lowongan", ids)
          .order("id_lamaran", { ascending: false });

        const dataLamaran = resLamaran.data || [];
        setLamaranList(dataLamaran);

        if (!selectedKeyRef.current && dataLamaran.length > 0) {
          const first = dataLamaran[0];
          const key = `${first.id_lowongan}__${String(
            first.email_pelamar || first.email || first.nama_pelamar || ""
          )
            .trim()
            .toLowerCase()}`;
          setSelectedPelamarKey(key);
        }
      } else {
        setLamaranList([]);
      }
    } finally {
      if (tampilkanLoading) setLoading(false);
      sedangMemuatRef.current = false;
    }
  }

  function cariProfilPelamar(nama?: string, email?: string) {
    const emKey = String(email || "").trim().toLowerCase();
    const nmKey = String(nama || "").trim().toLowerCase();
    return profilPelamarMap[emKey] || profilPelamarMap[nmKey] || null;
  }

  const daftarKontakChat = (() => {
    const mapKontak = new Map<
      string,
      {
        key: string;
        id_lowongan: any;
        posisi: string;
        nama_perusahaan: string;
        nama_pelamar: string;
        email_pelamar: string;
        no_hp: string;
        pendidikan: string;
        alamat: string;
        pengalaman: string;
        keahlian: string;
        ringkasanCv: string;
        linkCv: string;
        catatan: string;
        lamaran: any;
        profil: any;
        jumlahPesan: number;
      }
    >();

    for (const l of lamaranList) {
      const identitas = String(l.email_pelamar || l.email || l.nama_pelamar || "")
        .trim()
        .toLowerCase();
      const key = `${l.id_lowongan}__${identitas}`;
      const p = cariProfilPelamar(l.nama_pelamar, l.email_pelamar || l.email);

      mapKontak.set(key, {
        key,
        id_lowongan: l.id_lowongan,
        posisi: l.lowongan?.posisi || "Lowongan",
        nama_perusahaan: l.lowongan?.perusahaan?.nama_perusahaan || "Perusahaan",
        nama_pelamar:
          ambilNilaiPertama(l, ["nama_pelamar", "nama_lengkap", "nama"]) ||
          ambilNilaiPertama(p, ["nama_lengkap", "nama"]) ||
          "Pelamar",
        email_pelamar:
          ambilNilaiPertama(l, ["email_pelamar", "email"]) ||
          ambilNilaiPertama(p, ["email"]) ||
          "-",
        no_hp:
          ambilNilaiPertama(l, ["no_hp", "telepon", "no_telepon", "wa"]) ||
          ambilNilaiPertama(p, ["no_hp", "telepon", "no_telepon", "wa"]) ||
          "-",
        pendidikan:
          ambilNilaiPertama(p, [
            "pendidikan",
            "pendidikan_terakhir",
            "jenjang_pendidikan",
            "jurusan",
          ]) ||
          ambilNilaiPertama(l, ["pendidikan", "pendidikan_terakhir", "jurusan"]) ||
          "-",
        alamat:
          ambilNilaiPertama(p, ["alamat", "domisili", "kota"]) ||
          ambilNilaiPertama(l, ["alamat", "domisili"]) ||
          "-",
        pengalaman:
          ambilNilaiPertama(p, ["pengalaman", "pengalaman_kerja", "riwayat_kerja"]) ||
          ambilNilaiPertama(l, ["pengalaman", "pengalaman_kerja"]) ||
          "-",
        keahlian:
          ambilNilaiPertama(p, ["keahlian", "skill", "skills", "kompetensi"]) ||
          ambilNilaiPertama(l, ["keahlian", "skill"]) ||
          "-",
        ringkasanCv:
          ambilNilaiPertama(p, [
            "cv",
            "ringkasan_cv",
            "tentang_saya",
            "bio",
            "profil_singkat",
          ]) ||
          ambilNilaiPertama(l, ["cv", "ringkasan_cv", "cover_letter", "pesan_lamaran"]) ||
          "",
        linkCv:
          ambilNilaiPertama(l, [
            "cv_url",
            "file_cv",
            "link_cv",
            "url_cv",
            "portofolio",
            "portfolio",
          ]) ||
          ambilNilaiPertama(p, [
            "cv_url",
            "file_cv",
            "link_cv",
            "url_cv",
            "portofolio",
            "portfolio",
          ]) ||
          "",
        catatan: ambilNilaiPertama(l, ["catatan", "motivasi"]) || "",
        lamaran: l,
        profil: p,
        jumlahPesan: 0,
      });
    }

    for (const c of chatList) {
      const identitas = String(c.email_pelamar || c.nama_pelamar || "pelamar")
        .trim()
        .toLowerCase();
      const key = `${c.id_lowongan ?? "umum"}__${identitas}`;
      const p = cariProfilPelamar(c.nama_pelamar, c.email_pelamar);
      const existing = mapKontak.get(key);

      if (existing) {
        existing.jumlahPesan += 1;
      } else {
        const lowonganCocok = lowonganList.find(
          (lw: any) => String(lw.id_lowongan) === String(c.id_lowongan)
        );
        mapKontak.set(key, {
          key,
          id_lowongan: c.id_lowongan ?? lowonganList[0]?.id_lowongan ?? null,
          posisi: lowonganCocok?.posisi || "Lowongan",
          nama_perusahaan: lowonganCocok?.perusahaan?.nama_perusahaan || "Perusahaan",
          nama_pelamar:
            ambilNilaiPertama(p, ["nama_lengkap", "nama"]) || c.nama_pelamar || "Pelamar",
          email_pelamar: ambilNilaiPertama(p, ["email"]) || c.email_pelamar || "-",
          no_hp: ambilNilaiPertama(p, ["no_hp", "telepon", "no_telepon"]) || "-",
          pendidikan:
            ambilNilaiPertama(p, ["pendidikan", "pendidikan_terakhir", "jurusan"]) || "-",
          alamat: ambilNilaiPertama(p, ["alamat", "domisili"]) || "-",
          pengalaman:
            ambilNilaiPertama(p, ["pengalaman", "pengalaman_kerja"]) || "-",
          keahlian: ambilNilaiPertama(p, ["keahlian", "skill", "skills"]) || "-",
          ringkasanCv:
            ambilNilaiPertama(p, ["cv", "ringkasan_cv", "tentang_saya", "bio"]) || "",
          linkCv:
            ambilNilaiPertama(p, ["cv_url", "file_cv", "link_cv", "portofolio"]) || "",
          catatan: "",
          lamaran: null,
          profil: p,
          jumlahPesan: 1,
        });
      }
    }

    return Array.from(mapKontak.values());
  })();

  const kontakAktif =
    daftarKontakChat.find((k) => k.key === selectedPelamarKey) ||
    daftarKontakChat[0] ||
    null;

  const riwayatPesanAktif = (() => {
    if (!kontakAktif) return [];

    const pesanLowongan = chatList.filter((c) => {
      if (kontakAktif.id_lowongan === null || kontakAktif.id_lowongan === undefined) {
        return true;
      }
      return (
        String(c.id_lowongan ?? "") === String(kontakAktif.id_lowongan) ||
        c.id_lowongan === null ||
        c.id_lowongan === undefined
      );
    });

    if (pesanLowongan.length > 0) return pesanLowongan;

    if (kontakAktif.lamaran) {
      return [
        {
          id_chat: `auto-rekruter-${kontakAktif.id_lowongan}`,
          pengirim: "pelamar",
          isi_pesan: `Halo HRD ${kontakAktif.nama_perusahaan}, saya ${kontakAktif.nama_pelamar} baru saja mengirimkan lamaran untuk posisi ${kontakAktif.posisi}.`,
          created_at: kontakAktif.lamaran.created_at || "",
        },
      ];
    }

    return [];
  })();

  useEffect(() => {
    if (areaPesanRef.current) {
      areaPesanRef.current.scrollTop = areaPesanRef.current.scrollHeight;
    }
  }, [riwayatPesanAktif.length, selectedPelamarKey, tab]);

  async function handleKirimPesanAktif(e: React.FormEvent) {
    e.preventDefault();
    if (!kontakAktif || !pesanBaru.trim() || mengirimPesan) return;

    const teksKirim = pesanBaru.trim();
    setMengirimPesan(true);

    const emailClean =
      kontakAktif.email_pelamar && kontakAktif.email_pelamar !== "-"
        ? kontakAktif.email_pelamar
        : null;

    const { data, error } = await supabase
      .from("pesan_chat")
      .insert([
        {
          id_lowongan: kontakAktif.id_lowongan,
          nama_pelamar: kontakAktif.nama_pelamar,
          email_pelamar: emailClean,
          pengirim: "rekruter",
          isi_pesan: teksKirim,
        },
      ])
      .select();

    setMengirimPesan(false);

    if (error) {
      alert("Gagal mengirim pesan: " + error.message);
      return;
    }

    setPesanBaru("");
    if (data && data.length > 0) {
      setChatList((prev) => urutkanPesan([...prev, ...data]));
    }
    await muatDataPerusahaan(perusahaanId, false);
  }

  async function handleHapusPesan(idChat: number | string) {
    if (String(idChat).startsWith("auto-")) return;
    if (!confirm("Hapus pesan ini?")) return;
    const { error } = await supabase.from("pesan_chat").delete().eq("id_chat", idChat);
    if (error) {
      alert("Gagal menghapus pesan: " + error.message);
      return;
    }
    setChatList((prev) =>
      prev.filter((item) => String(ambilIdChat(item)) !== String(idChat))
    );
    await muatDataPerusahaan(perusahaanId, false);
  }

  function bukaModalTambah() {
    setEditingLowonganId(null);
    setFormLowongan(FORM_LOWONGAN_KOSONG);
    setOpenModal(true);
  }

  function bukaModalEdit(item: any) {
    setEditingLowonganId(item.id_lowongan);
    setFormLowongan({
      id_kategori: item.id_kategori ? String(item.id_kategori) : "",
      industri: item.industri || "Operasional & Teknik",
      id_lokasi: item.id_lokasi ? String(item.id_lokasi) : "",
      posisi: item.posisi || "",
      tipe_kerja:
        item.tipe_kerja || `${item.jenis || "Full Time"} - ${item.sistem_kerja || "WFO"}`,
      gaji: formatRupiah(item.gaji) || item.gaji || "",
      pengalaman: item.pengalaman || "Fresh Graduate",
      pendidikan_min: item.pendidikan_min || "Min. SMA/SMK",
      batas_lamaran: item.batas_lamaran ? String(item.batas_lamaran).slice(0, 10) : "",
      status: item.status || "Dibuka",
      deskripsi: item.deskripsi || "",
      kualifikasi: item.kualifikasi || "",
    });
    setOpenModal(true);
  }

  async function handleSimpanLowongan(e: React.FormEvent) {
    e.preventDefault();
    if (!perusahaanId) return;
    setSubmitting(true);

    const bagianTipe = formLowongan.tipe_kerja.split(" - ");
    const jenisKerja = bagianTipe[0] || formLowongan.tipe_kerja;
    const sistemKerja = bagianTipe[1] || "WFO";
    const gajiTerformat = formatRupiah(formLowongan.gaji) || formLowongan.gaji.trim();

    const payload: Record<string, any> = {
      id_perusahaan: perusahaanId,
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
      ? await supabase
          .from("lowongan")
          .update(payload)
          .eq("id_lowongan", editingLowonganId)
          .eq("id_perusahaan", perusahaanId)
      : await supabase.from("lowongan").insert([payload]);

    setSubmitting(false);

    if (!res.error) {
      setOpenModal(false);
      setEditingLowonganId(null);
      setFormLowongan(FORM_LOWONGAN_KOSONG);
      muatDataPerusahaan(perusahaanId, false);
    } else {
      alert("Gagal menyimpan lowongan: " + res.error.message);
    }
  }

  async function handleHapusLowongan(id: number) {
    if (!confirm("Hapus lowongan perusahaan ini?")) return;
    const { error } = await supabase
      .from("lowongan")
      .delete()
      .eq("id_lowongan", id)
      .eq("id_perusahaan", perusahaanId);
    if (error) {
      alert("Gagal menghapus lowongan: " + error.message);
      return;
    }
    muatDataPerusahaan(perusahaanId, false);
  }

  async function handleUbahStatusLamaran(idLamaran: number, statusBaru: string) {
    const targetLamaran = lamaranList.find(
      (item) => Number(item.id_lamaran) === Number(idLamaran)
    );

    const { error } = await supabase
      .from("lamaran")
      .update({ status_lamaran: statusBaru })
      .eq("id_lamaran", idLamaran);

    if (error) {
      alert("Gagal mengubah status lamaran: " + error.message);
      return;
    }

    if (targetLamaran) {
      const namaTarget =
        ambilNilaiPertama(targetLamaran, ["nama_pelamar", "nama_lengkap", "nama"]) ||
        "Pelamar";
      const emailTarget = ambilNilaiPertama(targetLamaran, ["email_pelamar", "email"]);
      const posisiTarget = targetLamaran.lowongan?.posisi || "Lowongan";
      const perusahaanTarget =
        targetLamaran.lowongan?.perusahaan?.nama_perusahaan ||
        adminNama ||
        "Perusahaan";

      const isiOtomatis = buatPesanStatusLamaran(
        statusBaru,
        namaTarget,
        posisiTarget,
        perusahaanTarget
      );

      if (isiOtomatis) {
        const { data: chatBaru, error: errChat } = await supabase
          .from("pesan_chat")
          .insert([
            {
              id_lowongan: targetLamaran.id_lowongan ?? null,
              nama_pelamar: namaTarget,
              email_pelamar: emailTarget || null,
              pengirim: "rekruter",
              isi_pesan: isiOtomatis,
            },
          ])
          .select();

        if (errChat) {
          alert(
            "Status lamaran tersimpan, tetapi pesan otomatis gagal dikirim: " +
              errChat.message
          );
        } else if (chatBaru && chatBaru.length > 0) {
          setChatList((prev) => urutkanPesan([...prev, ...chatBaru]));
          const keyTarget = `${targetLamaran.id_lowongan}__${String(
            emailTarget || namaTarget
          )
            .trim()
            .toLowerCase()}`;
          setSelectedPelamarKey(keyTarget);
        }
      }
    }

    await muatDataPerusahaan(perusahaanId, false);
  }

  async function handleHapusLamaran(idLamaran: number) {
    if (!confirm("Hapus data lamaran ini?")) return;
    const { error } = await supabase.from("lamaran").delete().eq("id_lamaran", idLamaran);
    if (error) {
      alert("Gagal menghapus lamaran: " + error.message);
      return;
    }
    muatDataPerusahaan(perusahaanId, false);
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
        Memeriksa akses rekruter...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size={32} />
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Panel Rekruter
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

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Dashboard Rekruter Perusahaan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Kelola lowongan, lamaran, serta data pribadi &amp; CV pelamar di ruang chat.
            </p>
          </div>

          <button
            type="button"
            onClick={bukaModalTambah}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Pasang Lowongan</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Lowongan Saya</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{lowonganList.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Lamaran Masuk</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{lamaranList.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Pesan Chat</p>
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
            <span>Lowongan Saya</span>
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
            <span>Pelamar</span>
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
            <span>Chat Pelamar</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Memuat data perusahaan...
          </div>
        ) : tab === "lowongan" ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Posisi</th>
                  <th className="py-3 px-4">Tipe &amp; Gaji</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowonganList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                      Belum ada lowongan untuk perusahaan ini.
                    </td>
                  </tr>
                ) : (
                  lowonganList.map((item) => (
                    <tr key={item.id_lowongan}>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{item.posisi}</div>
                        <div className="text-[11px] font-normal text-slate-500">
                          {item.pengalaman || "Fresh Graduate"} •{" "}
                          {item.pendidikan_min || "Min. SMA/SMK"}
                        </div>
                      </td>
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
                      <td className="py-3 px-4">{item.status}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => bukaModalEdit(item)}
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === "lamaran" ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Nama Pelamar</th>
                  <th className="py-3 px-4">Posisi</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lamaranList.map((l) => (
                  <tr key={l.id_lamaran}>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {l.nama_pelamar}
                    </td>
                    <td className="py-3 px-4">{l.lowongan?.posisi || "-"}</td>
                    <td className="py-3 px-4">{l.no_hp || l.email}</td>
                    <td className="py-3 px-4">
                      <select
                        value={l.status_lamaran || "Menunggu"}
                        onChange={(e) =>
                          handleUbahStatusLamaran(l.id_lamaran, e.target.value)
                        }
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
        ) : daftarKontakChat.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Belum ada pelamar yang melamar atau mengirim chat untuk lowongan perusahaan ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                Daftar Pelamar ({daftarKontakChat.length})
              </div>
              <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                {daftarKontakChat.map((k) => {
                  const aktif = kontakAktif?.key === k.key;
                  return (
                    <button
                      key={k.key}
                      type="button"
                      onClick={() => setSelectedPelamarKey(k.key)}
                      className={`w-full text-left p-3.5 transition cursor-pointer ${
                        aktif
                          ? "bg-blue-50/80 border-l-4 border-blue-600"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {k.nama_pelamar}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {k.jumlahPesan} pesan
                        </span>
                      </div>
                      <p className="text-xs text-blue-700 font-medium mt-0.5">{k.posisi}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {k.email_pelamar}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {kontakAktif && (
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <User className="w-4 h-4 text-blue-600" />
                        <span>Data Pribadi &amp; CV — {kontakAktif.nama_pelamar}</span>
                      </h2>
                      <p className="text-xs text-slate-500">
                        Posisi dilamar:{" "}
                        <span className="font-semibold text-slate-700">
                          {kontakAktif.posisi}
                        </span>
                      </p>
                    </div>
                    {kontakAktif.lamaran?.status_lamaran && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        Status: {kontakAktif.lamaran.status_lamaran}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{kontakAktif.email_pelamar}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{kontakAktif.no_hp}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl">
                      <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Pendidikan: {kontakAktif.pendidikan}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Alamat: {kontakAktif.alamat}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2 text-xs text-slate-700">
                    <div className="font-bold text-slate-900 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-blue-600" />
                        <span>Ringkasan CV &amp; Profil</span>
                      </span>
                      {kontakAktif.linkCv && (
                        <a
                          href={kontakAktif.linkCv}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                        >
                          <span>Buka CV / Portofolio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <p>
                      <span className="font-semibold">Pengalaman Kerja:</span>{" "}
                      {kontakAktif.pengalaman}
                    </p>
                    <p>
                      <span className="font-semibold">Keahlian / Skill:</span>{" "}
                      {kontakAktif.keahlian}
                    </p>
                    {kontakAktif.ringkasanCv && (
                      <div className="pt-1 border-t border-slate-200/70">
                        <span className="font-semibold block mb-0.5">
                          Isi / Ringkasan CV:
                        </span>
                        <p className="whitespace-pre-line text-slate-700">
                          {kontakAktif.ringkasanCv}
                        </p>
                      </div>
                    )}
                    {kontakAktif.catatan && (
                      <p>
                        <span className="font-semibold">Catatan Lamaran:</span>{" "}
                        {kontakAktif.catatan}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Chat dengan {kontakAktif.nama_pelamar} ({kontakAktif.posisi})
                    </span>
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      Live Chat
                    </span>
                  </div>

                  <div
                    ref={areaPesanRef}
                    className="p-4 space-y-3 max-h-[340px] overflow-y-auto bg-[#efeae2]/50"
                  >
                    {riwayatPesanAktif.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        Belum ada pesan chat dengan pelamar ini. Kirim pesan pertama di bawah.
                      </p>
                    ) : (
                      riwayatPesanAktif.map((msg, idx) => {
                        const dariRekruter = adalahPengirimRekruter(msg.pengirim);
                        const idMsg = ambilIdChat(msg);
                        return (
                          <div
                            key={idMsg ?? `msg-${idx}`}
                            className={`flex ${dariRekruter ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[78%] px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-line ${
                                dariRekruter
                                  ? "bg-blue-600 text-white rounded-2xl rounded-tr-xs"
                                  : "bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-tl-xs"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 mb-1">
                                <span
                                  className={`text-[11px] font-bold ${
                                    dariRekruter ? "text-blue-100" : "text-blue-700"
                                  }`}
                                >
                                  {dariRekruter
                                    ? `Anda (${adminNama})`
                                    : kontakAktif.nama_pelamar}
                                </span>
                                {idMsg !== undefined && !String(idMsg).startsWith("auto-") && (
                                  <button
                                    type="button"
                                    onClick={() => handleHapusPesan(idMsg)}
                                    className={`text-[10px] hover:underline cursor-pointer ${
                                      dariRekruter ? "text-blue-100" : "text-rose-600"
                                    }`}
                                  >
                                    Hapus
                                  </button>
                                )}
                              </div>
                              <p className="leading-relaxed">{ambilIsiPesan(msg)}</p>
                              <div
                                className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                                  dariRekruter ? "text-blue-100" : "text-slate-400"
                                }`}
                              >
                                <span>{formatJamChat(ambilWaktuPesan(msg))}</span>
                                {dariRekruter && <CheckCheck className="w-3.5 h-3.5" />}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handleKirimPesanAktif}
                    className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={pesanBaru}
                      onChange={(e) => setPesanBaru(e.target.value)}
                      placeholder={`Ketik balasan ke ${kontakAktif.nama_pelamar}...`}
                      className="flex-1 bg-slate-100 focus:bg-white border border-slate-200 focus:border-blue-500 focus:outline-none rounded-full px-4 py-2 text-xs sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={mengirimPesan || !pesanBaru.trim()}
                      className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{mengirimPesan ? "Mengirim..." : "Kirim"}</span>
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {openModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingLowonganId ? "Edit Lowongan" : "Pasang Lowongan Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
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
                <label className="block text-xs font-semibold mb-1">Posisi</label>
                <input
                  type="text"
                  required
                  value={formLowongan.posisi}
                  onChange={(e) =>
                    setFormLowongan({ ...formLowongan, posisi: e.target.value })
                  }
                  placeholder="Contoh: Staff Admin / Operator"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Industri / Bidang
                  </label>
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
                  <label className="block text-xs font-semibold mb-1">
                    Kategori Database
                  </label>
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
                  <label className="block text-xs font-semibold mb-1">
                    Tipe &amp; Sistem Kerja
                  </label>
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
                  <label className="block text-xs font-semibold mb-1">
                    Pendidikan Minimal
                  </label>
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
                    Gaji (Otomatis Rp &amp; Titik)
                  </label>
                  <input
                    type="text"
                    required
                    value={formLowongan.gaji}
                    onChange={(e) =>
                      setFormLowongan({
                        ...formLowongan,
                        gaji: formatRupiah(e.target.value),
                      })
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
                  onChange={(e) =>
                    setFormLowongan({ ...formLowongan, status: e.target.value })
                  }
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
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
              >
                {submitting
                  ? "Menyimpan..."
                  : editingLowonganId
                  ? "Simpan Perubahan"
                  : "Simpan Lowongan"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}