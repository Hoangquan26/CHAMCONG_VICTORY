import './globals.css';
import React from 'react';
import BottomNav from '@/components/BottomNav';
import AppProviders from '@/components/AppProviders';
import { Inter } from 'next/font/google';

export const metadata = {
  title: 'Victory GV',
  description: 'Lịch dạy & chấm công cá nhân',
};

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={`${inter.className} min-h-screen bg-gradient-to-b from-brand-50 to-white`}>
        <AppProviders>
          <div className="container max-w-md pb-28 md:max-w-3xl lg:max-w-4xl">
            <header className="pt-6 pb-4">
              <div className="flex items-center justify-between rounded-3xl border border-white/60 bg-white/70 px-5 py-4 shadow-sm backdrop-blur">
                <div className="space-y-1">
                  <h1 className="text-xl font-semibold text-gray-900">Victory GV</h1>
                  <p className="text-xs text-gray-500">Lịch dạy · Chấm công · Lương</p>
                </div>
                <a
                  className="rounded-full bg-brand-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
                  href="/schedule"
                >
                  + Lên lịch
                </a>
              </div>
            </header>
            <main className="pb-32 md:pb-36">{children}</main>
          </div>
          <BottomNav />
        </AppProviders>
      </body>
    </html>
  );
}
