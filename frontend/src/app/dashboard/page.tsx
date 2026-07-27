"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

// Mock live data for watchlist
interface StockItem {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  recommendation: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  confidence: number;
  volume: string;
  sparkline: number[];
}

const initialWatchlist: StockItem[] = [
  { symbol: "RELIANCE", name: "Reliance Industries Ltd.", price: 1280.00, change: 2.10, changePercent: 0.16, recommendation: "Sell", confidence: 50, volume: "5.4M", sparkline: [1295, 1290, 1285, 1282, 1284, 1279, 1280] },
  { symbol: "TCS", name: "Tata Consultancy Services Ltd.", price: 3420.50, change: 48.30, changePercent: 1.43, recommendation: "Strong Buy", confidence: 88, volume: "1.2M", sparkline: [3350, 3362, 3380, 3395, 3402, 3410, 3420.5] },
  { symbol: "HDFCBANK", name: "HDFC Bank Ltd.", price: 1610.25, change: -12.40, changePercent: -0.76, recommendation: "Hold", confidence: 60, volume: "9.1M", sparkline: [1630, 1625, 1615, 1620, 1612, 1608, 1610.25] },
  { symbol: "INFY", name: "Infosys Ltd.", price: 1485.60, change: 18.90, changePercent: 1.29, recommendation: "Buy", confidence: 74, volume: "4.8M", sparkline: [1460, 1465, 1472, 1468, 1479, 1482, 1485.6] },
  { symbol: "SBIN", name: "State Bank of India", price: 582.40, change: -4.80, changePercent: -0.82, recommendation: "Sell", confidence: 55, volume: "12.3M", sparkline: [592, 590, 586, 588, 584, 580, 582.4] },
  { symbol: "TATASTEEL", name: "Tata Steel Ltd.", price: 122.35, change: 3.15, changePercent: 2.64, recommendation: "Strong Buy", confidence: 91, volume: "22.1M", sparkline: [118, 119.5, 120.2, 121, 119.8, 121.5, 122.35] }
];

export default function Dashboard() {
  const [watchlist, setWatchlist] = useState<StockItem[]>(initialWatchlist);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStock, setSelectedStock] = useState<StockItem>(initialWatchlist[0]);
  const [newSymbol, setNewSymbol] = useState("");
  
  const [picks, setPicks] = useState<any[]>([]);
  const [activePickType, setActivePickType] = useState<'BUY' | 'SHORT' | 'CALL'>('BUY');
  const [expandedPickSymbol, setExpandedPickSymbol] = useState<string | null>(null);
  const [loadingPicks, setLoadingPicks] = useState(true);

  useEffect(() => {
    const fetchPicks = async () => {
      try {
        const response = await fetch('/api/stock/daily-scans');
        const result = await response.json();
        if (result && result.picks) {
          setPicks(result.picks);
        }
      } catch (error) {
        console.error("Failed to fetch daily scans:", error);
      } finally {
        setLoadingPicks(false);
      }
    };
    fetchPicks();
  }, []);

  const handleAddStock = () => {
    if (!newSymbol.trim()) return;
    const symbol = newSymbol.trim().toUpperCase();
    
    if (watchlist.some(s => s.symbol === symbol)) {
      setNewSymbol("");
      return;
    }
    
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) {
      hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    }
    const seed = Math.abs(hash) % 100;
    const price = seed * 45 + 120;
    const change = (seed % 5 - 2) * 2.3;
    const changePercent = (change / price) * 100;
    const recommendations: StockItem['recommendation'][] = ["Strong Buy", "Buy", "Hold", "Sell", "Strong Sell"];
    const recommendation = recommendations[seed % 5];
    const confidence = 50 + (seed % 45);
    const volume = (seed * 0.15 + 1.0).toFixed(1) + "M";
    
    const sparkline = [];
    let p = price * 0.95;
    for (let j = 0; j < 7; j++) {
      p += (Math.sin(j + seed) * (price * 0.015));
      sparkline.push(p);
    }
    sparkline.push(price);

    const newStock: StockItem = {
      symbol,
      name: `${symbol} Ltd.`,
      price,
      change,
      changePercent,
      recommendation,
      confidence,
      volume,
      sparkline
    };

    setWatchlist([newStock, ...watchlist]);
    setSelectedStock(newStock);
    setNewSymbol("");
  };

  const filteredWatchlist = watchlist.filter(stock => 
    stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRecommendationBadge = (rec: string) => {
    switch (rec) {
      case "Strong Buy":
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Strong Buy</span>;
      case "Buy":
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">Buy</span>;
      case "Hold":
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">Hold</span>;
      case "Sell":
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">Sell</span>;
      case "Strong Sell":
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">Strong Sell</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-500/10 text-slate-400 border border-slate-500/20">Neutral</span>;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title & Search bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Market Dashboard
          </h2>
          <p className="text-slate-400 text-sm mt-1">Real-time scans & AI trading signals for NSE Indian Stocks.</p>
        </div>
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-sm pointer-events-none">
            🔍
          </span>
          <input 
            type="text" 
            placeholder="Search stock symbol or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0e1322] border border-[rgba(255,255,255,0.06)] text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 text-sm transition"
          />
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Watchlist Section */}
        <div className="xl:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span>🌟</span>
                <span>My Scan Watchlist</span>
              </h3>
              
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="ADD SYMBOL (e.g. ITC)"
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
                  className="px-3 py-1.5 rounded-lg bg-[#0e1322] border border-[rgba(255,255,255,0.06)] text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 transition w-36 sm:w-44"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddStock();
                  }}
                />
                <button
                  onClick={handleAddStock}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition whitespace-nowrap"
                >
                  + Add
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(255,255,255,0.05)] text-slate-400 text-xs font-semibold uppercase tracking-wider pb-3">
                    <th className="py-3 px-4">Symbol</th>
                    <th className="py-3 px-4">LTP (INR)</th>
                    <th className="py-3 px-4">Change %</th>
                    <th className="py-3 px-4">Trend Chart</th>
                    <th className="py-3 px-4">AI Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(255,255,255,0.03)]">
                  {filteredWatchlist.map((stock) => (
                    <tr 
                      key={stock.symbol}
                      onClick={() => setSelectedStock(stock)}
                      className={`hover:bg-[#121a2e]/30 cursor-pointer transition ${selectedStock.symbol === stock.symbol ? 'bg-[#121a2e]/50 border-l-2 border-indigo-500' : ''}`}
                    >
                      <td className="py-4 px-4">
                        <p className="font-extrabold text-sm text-white">{stock.symbol}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[150px]">{stock.name}</p>
                      </td>
                      <td className="py-4 px-4 font-bold text-sm">
                        ₹{stock.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className={`py-4 px-4 font-bold text-sm ${stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                      </td>
                      <td className="py-4 px-4">
                        <svg className="w-20 h-6" viewBox="0 0 100 30">
                          <polyline
                            fill="none"
                            stroke={stock.change >= 0 ? "#10b981" : "#f43f5e"}
                            strokeWidth="2"
                            points={stock.sparkline.map((val, idx) => {
                              const min = Math.min(...stock.sparkline);
                              const max = Math.max(...stock.sparkline);
                              const spread = max - min || 1;
                              const x = (idx / (stock.sparkline.length - 1)) * 100;
                              const y = 30 - ((val - min) / spread) * 26 - 2;
                              return `${x},${y}`;
                            }).join(' ')}
                          />
                        </svg>
                      </td>
                      <td className="py-4 px-4">
                        {getRecommendationBadge(stock.recommendation)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Side Panel: Selected Stock Summary */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl bg-[#0c1221]/80 relative overflow-hidden">
            {/* Background glowing gradient */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -z-10"></div>
            
            <div className="border-b border-[rgba(255,255,255,0.06)] pb-4 mb-6">
              <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-bold">Selected Insight</span>
              <h3 className="text-2xl font-extrabold text-white mt-1">{selectedStock.symbol}</h3>
              <p className="text-xs text-slate-400">{selectedStock.name}</p>
            </div>
            
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-[#090e1a] p-4 rounded-xl border border-[rgba(255,255,255,0.04)]">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">Last Traded Price</p>
                  <p className="text-xl font-black text-white mt-0.5">₹{selectedStock.price.toFixed(2)}</p>
                </div>
                <span className={`text-sm font-black px-2.5 py-1 rounded-lg ${selectedStock.change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {selectedStock.change >= 0 ? '▲' : '▼'} {selectedStock.changePercent.toFixed(2)}%
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-xs py-1 border-b border-[rgba(255,255,255,0.03)]">
                  <span className="text-slate-400">AI Confidence Rating</span>
                  <span className="font-semibold text-white">{selectedStock.confidence}%</span>
                </div>
                <div className="w-full bg-[#12192c] rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" 
                    style={{ width: `${selectedStock.confidence}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-[#0f1526]/50 p-4 rounded-xl border border-[rgba(255,255,255,0.04)] space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">AI Trade Idea</h4>
                <div className="flex justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400">Recommendation</p>
                    <p className="text-sm font-black text-white">{selectedStock.recommendation}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Stop Loss</p>
                    <p className="text-sm font-black text-rose-400">₹{(selectedStock.price * 0.98).toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Target 1</p>
                    <p className="text-sm font-black text-emerald-400">₹{(selectedStock.price * 1.03).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link 
                  href={`/analysis/${selectedStock.symbol}`}
                  className="block w-full py-3 text-center bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-xl text-xs font-bold tracking-wide transition shadow-lg shadow-indigo-600/20"
                >
                  Launch Full AI Analysis Screen
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Daily Market Scanner & Picks */}
      <div className="glass-panel p-6 rounded-2xl bg-[#0c1221]/90">
        <div className="border-b border-[rgba(255,255,255,0.06)] pb-4 mb-6">
          <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black">AI Daily Market Scanner</span>
          <h3 className="text-xl font-bold text-white mt-1">Daily Trading Signals & Picks</h3>
          <p className="text-xs text-slate-400 mt-1">Deep indicators scan on NSE Blue-chip stocks. Select a card to view the detailed AI report.</p>
        </div>

        {/* Tab Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActivePickType('BUY')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition select-none focus:outline-none ${activePickType === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-[#0b101c] text-slate-400 border border-transparent hover:text-white'}`}
          >
            🟢 BUY PICKS (LONG)
          </button>
          <button
            onClick={() => setActivePickType('SHORT')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition select-none focus:outline-none ${activePickType === 'SHORT' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-[#0b101c] text-slate-400 border border-transparent hover:text-white'}`}
          >
            🔴 SELL / SHORT PICKS
          </button>
          <button
            onClick={() => setActivePickType('CALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition select-none focus:outline-none ${activePickType === 'CALL' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-[#0b101c] text-slate-400 border border-transparent hover:text-white'}`}
          >
            ⚡ OPTION CALL SQUEEZES
          </button>
        </div>

        {/* Picks Grid */}
        {loadingPicks ? (
          <div className="flex flex-col items-center py-12 space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            <p className="text-xs text-slate-500">Scanning indicators...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {picks
              .filter(p => {
                if (activePickType === 'BUY') return p.type === 'BUY';
                if (activePickType === 'SHORT') return p.type === 'SHORT' || p.type === 'SELL';
                if (activePickType === 'CALL') return p.type === 'CALL';
                return false;
              })
              .map(p => (
                <div 
                  key={p.symbol}
                  className={`p-5 rounded-2xl bg-[#090d18] border border-[rgba(255,255,255,0.04)] hover:border-slate-700 transition flex flex-col space-y-4 cursor-pointer`}
                  onClick={() => setExpandedPickSymbol(expandedPickSymbol === p.symbol ? null : p.symbol)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-base font-extrabold text-white">{p.symbol}</h4>
                      <p className="text-[10px] text-slate-500">{p.name}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.type === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : p.type === 'CALL' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                      {p.type}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-[#060910] p-3 rounded-xl text-center">
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase">Trigger</p>
                      <p className="text-xs font-bold text-slate-200">₹{p.price.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase">Target 1</p>
                      <p className="text-xs font-bold text-emerald-400">₹{p.targetPrice.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase">Stop Loss</p>
                      <p className="text-xs font-bold text-rose-400">₹{p.stopLoss.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[200px] text-slate-300">🎯 {p.reason}</span>
                    <span className="text-[9px] text-indigo-400 font-bold uppercase">{expandedPickSymbol === p.symbol ? 'Collapse ▲' : 'View Report ▼'}</span>
                  </div>

                  {/* Expandable Why Report */}
                  {expandedPickSymbol === p.symbol && (
                    <div className="pt-3 border-t border-[rgba(255,255,255,0.05)] space-y-3 animate-fadeIn">
                      <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                        <div className="bg-[#0b101c] p-2 rounded-lg">
                          <p className="text-slate-500">RSI</p>
                          <p className="font-extrabold text-indigo-400 mt-0.5">{p.indicators.rsi}</p>
                        </div>
                        <div className="bg-[#0b101c] p-2 rounded-lg">
                          <p className="text-slate-500">MACD</p>
                          <p className="font-extrabold text-indigo-400 mt-0.5">{p.indicators.macd}</p>
                        </div>
                        <div className="bg-[#0b101c] p-2 rounded-lg">
                          <p className="text-slate-500">Volume</p>
                          <p className="font-extrabold text-indigo-400 mt-0.5">{p.indicators.volumeSpread}</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-950/60 rounded-xl space-y-1">
                        <p className="text-[9px] font-black uppercase text-indigo-400 tracking-wider">AI Insight & Analysis</p>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{p.whyReport}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

    </div>
  );
}
