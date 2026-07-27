import './globals.css';
import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'AI Trading Assistant - Indian Stock Market',
  description: 'Production-grade AI Trading Assistant for the NSE & BSE Stock Market.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen bg-[#05070c] text-white">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[rgba(255,255,255,0.06)] bg-[#070b13] flex flex-col fixed h-screen z-10">
          <div className="p-6 border-b border-[rgba(255,255,255,0.06)] flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center font-bold text-lg shadow-md shadow-indigo-500/20">
              A
            </div>
            <div>
              <h1 className="font-extrabold text-sm tracking-wide bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                ANTIGRAVITY
              </h1>
              <p className="text-[10px] text-indigo-400 uppercase tracking-widest font-semibold">
                Trading Bot
              </p>
            </div>
          </div>
          
          <nav className="flex-1 px-4 py-6 space-y-2">
            <Link 
              href="/dashboard"
              className="flex items-center space-x-3 px-4 py-3 rounded-xl transition text-sm font-medium hover:bg-slate-800 hover:text-white"
            >
              <span>📊</span>
              <span>Dashboard</span>
            </Link>
            <Link 
              href="/analysis"
              className="flex items-center space-x-3 px-4 py-3 rounded-xl transition text-sm font-medium hover:bg-slate-800 hover:text-white"
            >
              <span>📈</span>
              <span>Stock Analysis</span>
            </Link>
            <Link 
              href="/portfolio"
              className="flex items-center space-x-3 px-4 py-3 rounded-xl transition text-sm font-medium hover:bg-slate-800 hover:text-white"
            >
              <span>💼</span>
              <span>Portfolio</span>
            </Link>
          </nav>
          
          <div className="p-4 border-t border-[rgba(255,255,255,0.06)] bg-[#080d17] flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold border border-slate-700">
              IN
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Indian Trader</p>
              <p className="text-[10px] text-emerald-400 font-medium">● Connected</p>
            </div>
          </div>
        </aside>

        {/* Content Panel */}
        <div className="flex-1 pl-64 flex flex-col min-h-screen">
          <header className="h-16 border-b border-[rgba(255,255,255,0.06)] bg-[#05070c]/80 backdrop-blur-md sticky top-0 px-8 flex items-center justify-between z-10">
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <span>Markets:</span>
              <span className="font-semibold text-emerald-400">NSE Open</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-xs font-semibold">NIFTY 50</p>
                <p className="text-[10px] text-emerald-400 font-bold">24,320.50 (+0.45%)</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold">SENSEX</p>
                <p className="text-[10px] text-emerald-400 font-bold">79,802.10 (+0.38%)</p>
              </div>
            </div>
          </header>
          <main className="flex-1 p-8 bg-[#05070c]">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
