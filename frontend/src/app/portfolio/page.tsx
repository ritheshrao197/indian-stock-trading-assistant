"use client";

import React, { useState } from 'react';

interface HoldingItem {
  symbol: string;
  name: string;
  qty: number;
  avgPrice: number;
  ltp: number;
  sector: string;
  aiRating: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
}

const initialHoldings: HoldingItem[] = [
  { symbol: "TCS", name: "Tata Consultancy Services Ltd.", qty: 30, avgPrice: 3150.00, ltp: 3420.50, sector: "Technology", aiRating: "Strong Buy" },
  { symbol: "HDFCBANK", name: "HDFC Bank Ltd.", qty: 80, avgPrice: 1580.00, ltp: 1610.25, sector: "Financials", aiRating: "Hold" },
  { symbol: "TATASTEEL", name: "Tata Steel Ltd.", qty: 500, avgPrice: 110.50, ltp: 122.35, sector: "Materials", aiRating: "Strong Buy" },
  { symbol: "RELIANCE", name: "Reliance Industries Ltd.", qty: 45, avgPrice: 1310.00, ltp: 1280.00, sector: "Energy", aiRating: "Sell" }
];

export default function Portfolio() {
  const [holdings, setHoldings] = useState<HoldingItem[]>(initialHoldings);

  // Portfolio aggregates
  const totalInvestment = holdings.reduce((sum, h) => sum + (h.qty * h.avgPrice), 0);
  const currentVal = holdings.reduce((sum, h) => sum + (h.qty * h.ltp), 0);
  const totalPnL = currentVal - totalInvestment;
  const totalPnLPercent = (totalPnL / totalInvestment) * 100;
  
  const dailyPnL = holdings.reduce((sum, h) => {
    // Simulated daily moves
    const dailyChange = h.symbol === "TCS" || h.symbol === "TATASTEEL" ? 0.015 : -0.007;
    return sum + (h.qty * h.ltp * dailyChange);
  }, 0);

  const getAiBadge = (rating: string) => {
    switch (rating) {
      case "Strong Buy":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400">Strong Buy</span>;
      case "Buy":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-teal-500/10 text-teal-400">Buy</span>;
      case "Hold":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/10 text-amber-400">Hold</span>;
      case "Sell":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-500/10 text-rose-400">Sell</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-800 text-slate-400">Hold</span>;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          My Portfolio Tracker
        </h2>
        <p className="text-slate-400 text-sm mt-1">Monitor asset holdings, yield performance, and AI rebalancing advice.</p>
      </div>

      {/* Aggregate Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-panel p-5 rounded-2xl bg-[#0c1221]/90">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Current Net Worth</p>
          <h3 className="text-2xl font-black text-white mt-1">₹{currentVal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</h3>
          <p className="text-[10px] text-slate-500 mt-2">Invested: ₹{totalInvestment.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl bg-[#0c1221]/90">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Returns</p>
          <h3 className={`text-2xl font-black mt-1 ${totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            ₹{Math.abs(totalPnL).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </h3>
          <p className={`text-[10px] font-bold mt-2 ${totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {totalPnL >= 0 ? '▲' : '▼'} {totalPnLPercent.toFixed(2)}% (Absolute)
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl bg-[#0c1221]/90">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Today's Profit / Loss</p>
          <h3 className={`text-2xl font-black mt-1 ${dailyPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            ₹{Math.abs(dailyPnL).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </h3>
          <p className={`text-[10px] font-bold mt-2 ${dailyPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {dailyPnL >= 0 ? '+' : '-'}{(Math.abs(dailyPnL) / currentVal * 100).toFixed(2)}%
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl bg-[#0c1221]/90">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Holding Assets count</p>
          <h3 className="text-2xl font-black text-indigo-400 mt-1">{holdings.length}</h3>
          <p className="text-[10px] text-slate-500 mt-2">Sectors represented: 4</p>
        </div>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Holdings list */}
        <div className="xl:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-bold mb-6 flex items-center space-x-2">
              <span>💼</span>
              <span>My Active Holdings</span>
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(255,255,255,0.05)] text-slate-400 text-xs font-semibold uppercase tracking-wider pb-3">
                    <th className="py-3 px-4">Asset</th>
                    <th className="py-3 px-4">Qty</th>
                    <th className="py-3 px-4">Avg. Price</th>
                    <th className="py-3 px-4">LTP</th>
                    <th className="py-3 px-4">Gain / Loss</th>
                    <th className="py-3 px-4">AI Rec</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(255,255,255,0.03)]">
                  {holdings.map((h) => {
                    const cost = h.qty * h.avgPrice;
                    const value = h.qty * h.ltp;
                    const gain = value - cost;
                    const gainPercent = (gain / cost) * 100;
                    
                    return (
                      <tr key={h.symbol} className="hover:bg-[#121a2e]/30 transition">
                        <td className="py-4 px-4">
                          <p className="font-extrabold text-sm text-white">{h.symbol}</p>
                          <p className="text-[10px] text-slate-400">{h.name}</p>
                        </td>
                        <td className="py-4 px-4 text-xs font-bold text-slate-200">{h.qty}</td>
                        <td className="py-4 px-4 text-xs font-bold text-slate-200">₹{h.avgPrice.toFixed(2)}</td>
                        <td className="py-4 px-4 text-xs font-bold text-slate-200">₹{h.ltp.toFixed(2)}</td>
                        <td className={`py-4 px-4 text-xs font-bold ${gain >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          <p>₹{gain.toFixed(2)}</p>
                          <p className="text-[10px] font-semibold">{gain >= 0 ? '+' : ''}{gainPercent.toFixed(2)}%</p>
                        </td>
                        <td className="py-4 px-4">{getAiBadge(h.aiRating)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* AI Allocator advisory */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl bg-[#0c1221]/90 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl -z-10"></div>
            
            <div className="border-b border-[rgba(255,255,255,0.06)] pb-4 mb-5">
              <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black">AI Portfolio Allocator Advice</span>
              <h3 className="text-lg font-bold text-white mt-1">Optimization Signals</h3>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2">
                <div className="flex items-center space-x-2 text-rose-400 text-xs font-bold">
                  <span>⚠️</span>
                  <span>Exit Signal: RELIANCE</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Reliance is showing bearish indicators and trading below its EMA 200. Consider liquidating or trimming positions to avoid drawdown risk.
                </p>
              </div>

              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-2">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold">
                  <span>🌟</span>
                  <span>Accumulate: TATASTEEL & TCS</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Both stocks possess strong golden alignment EMAs and are rated "Strong Buy". Increase allocation on pullbacks.
                </p>
              </div>

              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-2">
                <div className="flex items-center space-x-2 text-indigo-400 text-xs font-bold">
                  <span>📊</span>
                  <span>Sector Allocation Health</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  You are slightly over-concentrated (42%) in the **Technology** sector. Consider diversifying into defensive sectors like **Pharmaceuticals** or utility stocks.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
