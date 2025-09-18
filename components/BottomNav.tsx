"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { I } from '@/components/icons';

const navItems = [
  { href: '/', label: 'Trang chủ', Icon: I.Home },
  { href: '/chamcong', label: 'Chấm công', Icon: I.Attend },
  { href: '/schedule', label: 'Lên lịch', Icon: I.Add },
  { href: '/payroll', label: 'Tính lương', Icon: I.Wallet },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-2 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto w-full max-w-md px-4 md:max-w-3xl lg:max-w-4xl">
        <div className="flex gap-1 rounded-3xl border border-white/70 bg-white/90 p-1.5 shadow-lg backdrop-blur">
          {navItems.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-medium transition ${
                  active ? 'bg-brand-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <Icon color={active ? '#ffffff' : '#4b5563'} width={22} height={22} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
