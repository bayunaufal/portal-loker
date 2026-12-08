"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, MessageCircle, User } from "lucide-react";

function BottomNavContent() {
  const pathname = usePathname();
  const [isAdminSession, setIsAdminSession] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsAdminSession(localStorage.getItem("admin_login") === "true");
    }
  }, [pathname]);

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/superadmin") ||
    isAdminSession
  ) {
    return null;
  }

  const items = [
    { label: "Lowongan", href: "/", icon: Briefcase, active: pathname === "/" },
    {
      label: "Chat",
      href: "/chat",
      icon: MessageCircle,
      active: pathname.startsWith("/chat"),
    },
    {
      label: "Saya",
      href: "/profile",
      icon: User,
      active: pathname.startsWith("/profile"),
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40">
      <div className="max-w-md mx-auto grid grid-cols-3 py-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 text-xs font-semibold transition ${
                item.active
                  ? "text-blue-600"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function BottomNav() {
  return (
    <Suspense fallback={null}>
      <BottomNavContent />
    </Suspense>
  );
}