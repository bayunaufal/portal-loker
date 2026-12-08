import Link from "next/link";

interface BrandLogoProps {
  showText?: boolean;
  size?: number;
}

export default function BrandLogo({ showText = true, size = 32 }: BrandLogoProps) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/icon.svg"
        alt="Logo TemuKarir"
        width={size}
        height={size}
        className="rounded-xl object-cover shrink-0"
      />
      {showText && (
        <span className="text-lg font-bold tracking-tight text-slate-900">
          Temu<span className="text-blue-600">Karir</span>
        </span>
      )}
    </Link>
  );
}