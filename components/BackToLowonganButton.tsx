import Link from "next/link";
import { ArrowLeft, Briefcase } from "lucide-react";

interface BackToLowonganButtonProps {
  label?: string;
}

export default function BackToLowonganButton({
  label = "Beranda Lowongan",
}: BackToLowonganButtonProps) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 text-slate-700 hover:text-blue-700 text-xs sm:text-sm font-semibold shadow-2xs transition"
    >
      <ArrowLeft className="w-4 h-4 text-blue-600" />
      <Briefcase className="w-4 h-4 text-slate-400" />
      <span>{label}</span>
    </Link>
  );
}