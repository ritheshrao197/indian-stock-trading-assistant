"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

// Types for analysis
interface TechnicalData {
  rsi: number;
  adx: number;
  current_price: number;
  change_percent: number;
  ema: {
    ema_9: number;
    ema_20: number;
    ema_50: number;
    ema_200: number;
  };
  macd: {
    macd: number;
    signal: number;
    histogram: number;
    trend: 'Bullish' | 'Bearish';
  };
  bollinger_bands: {
    upper: number;
    middle: number;
    lower: number;
    position: string;
  };
  supertrend: {
    signal: 'Buy' | 'Sell' | 'Neutral';
    value: number;
  };
  ichimoku: {
    tenkan: number;
    kijun: number;
    senkou_a: number;
    senkou_b: number;
    cloud_position: string;
  };
  pivots: {
    pivot: number;
    r1: number;
    r2: number;
    s1: number;
    s2: number;
    position: string;
  };
  vwap: number;
  atr: number;
}

interface PatternData {
  candlestick: { name: string; type: 'Bullish' | 'Bearish' | 'Neutral'; reliability: 'High' | 'Medium' | 'Low' }[];
  supports: number[];
  resistances: number[];
  charts: string[];
}

interface FundamentalData {
  market_cap: string;
  pe_ratio: number;
  eps: number;
  roe: number;
  roce: number;
  debt_to_equity: number;
  promoter_holding: number;
  fii_holding: number;
}

interface RecommendationResult {
  recommendation: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  confidence: number;
  best_strategy: string;
  entry_price: number;
  stop_loss: number;
  targets: { target_1: number; target_2: number; target_3: number };
  rrr: number;
  position_size: number;
  risk_level: 'Low' | 'Medium' | 'High';
  volatility: number;
  explanation: string;
}

export default function Analysis() {
  const searchParams = useSearchParams();
  const [symbol, setSymbol] = useState("RELIANCE");
  const [activeTab, setActiveTab] = useState<'technical' | 'fundamental' | 'volume'>('technical');
  const [toggleEMA, setToggleEMA] = useState(true);
  const [toggleBB, setToggleBB] = useState(false);
  const [toggleST, setToggleST] = useState(false);

  // States for analyzed stock details
  const [price, setPrice] = useState(1280.00);
  const [change, setChange] = useState(0.16);
  const [technical, setTechnical] = useState<TechnicalData | null>(null);
  const [patterns, setPatterns] = useState<PatternData | null>(null);
  const [fundamentals, setFundamentals] = useState<FundamentalData | null>(null);
  const [recommender, setRecommender] = useState<RecommendationResult | null>(null);

  // Chart coordinate generator helper
  const [chartPoints, setChartPoints] = useState<number[]>([]);

  useEffect(() => {
    const sym = searchParams.get('symbol');
    if (sym) {
      setSymbol(sym.toUpperCase());
    }
  }, [searchParams]);

  // Run mock analysis calculation when symbol changes
  useEffect(() => {
    runAnalysis();
  }, [symbol]);

  const runAnalysis = () => {
    // Generate base parameters based on stock ticker hash code for deterministic values
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) {
      hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    }
    const seed = Math.abs(hash) % 100;

    // LTP base price
    const basePrice = seed * 45 + 120;
    const isBullishSeed = seed % 3 !== 0; // 66% are bullish in mock data
    const dailyChange = (seed % 7) - 3.2; // -3.2% to +3.8%

    setPrice(basePrice);
    setChange(dailyChange);

    // Calculate ATR (approx 2.5% of price)
    const atrVal = basePrice * (0.015 + (seed % 15) / 500);

    // Dynamic indicators
    const mockTechnical: TechnicalData = {
      rsi: 30 + (seed % 50),
      adx: 15 + (seed % 25),
      current_price: basePrice,
      change_percent: dailyChange,
      ema: {
        ema_9: basePrice * 0.995,
        ema_20: basePrice * 0.99,
        ema_50: basePrice * 0.975,
        ema_200: basePrice * 0.95,
      },
      macd: {
        macd: basePrice * 0.005,
        signal: basePrice * 0.004,
        histogram: basePrice * 0.001,
        trend: isBullishSeed ? 'Bullish' : 'Bearish',
      },
      bollinger_bands: {
        upper: basePrice * 1.05,
        middle: basePrice,
        lower: basePrice * 0.95,
        position: dailyChange > 0 ? "Above Middle Band" : "Below Middle Band",
      },
      supertrend: {
        signal: isBullishSeed ? 'Buy' : 'Sell',
        value: isBullishSeed ? basePrice * 0.94 : basePrice * 1.06,
      },
      ichimoku: {
        tenkan: basePrice * 0.99,
        kijun: basePrice * 0.985,
        senkou_a: basePrice * 0.98,
        senkou_b: basePrice * 0.97,
        cloud_position: isBullishSeed ? "Above Cloud (Bullish)" : "Below Cloud (Bearish)",
      },
      pivots: {
        pivot: basePrice,
        r1: basePrice * 1.02,
        r2: basePrice * 1.04,
        s1: basePrice * 0.98,
        s2: basePrice * 0.96,
        position: dailyChange > 0 ? "Above Pivot (Bullish)" : "Below S1 (Bearish)",
      },
      vwap: basePrice * 1.002,
      atr: atrVal,
    };

    setTechnical(mockTechnical);

    // Candlestick pattern detection
    const detectedPatterns: PatternData['candlestick'] = [];
    if (seed % 2 === 0) {
      detectedPatterns.push({ name: "Hammer", type: "Bullish", reliability: "Medium" });
    }
    if (seed % 5 === 0) {
      detectedPatterns.push({ name: "Bullish Engulfing", type: "Bullish", reliability: "High" });
    }
    if (seed % 3 === 0) {
      detectedPatterns.push({ name: "Shooting Star", type: "Bearish", reliability: "Medium" });
    }

    const mockPatterns: PatternData = {
      candlestick: detectedPatterns.length > 0 ? detectedPatterns : [{ name: "Doji", type: "Neutral", reliability: "Low" }],
      supports: [basePrice * 0.97, basePrice * 0.94, basePrice * 0.90],
      resistances: [basePrice * 1.03, basePrice * 1.06, basePrice * 1.10],
      charts: isBullishSeed ? ["Flag", "Double Bottom"] : ["Double Top"],
    };

    setPatterns(mockPatterns);

    // Fundamentals
    const mockFundamentals: FundamentalData = {
      market_cap: `${((seed * 3.5) + 12).toFixed(1)} Lakh Cr`,
      pe_ratio: 15 + (seed % 35),
      eps: (basePrice / (15 + (seed % 35))),
      roe: 10 + (seed % 20),
      roce: 12 + (seed % 22),
      debt_to_equity: (seed % 100) / 100,
      promoter_holding: 40 + (seed % 35),
      fii_holding: 10 + (seed % 20),
    };

    setFundamentals(mockFundamentals);

    // Chart timeline values
    const chartPrices: number[] = [];
    let cur = basePrice * 0.95;
    for (let i = 0; i < 20; i++) {
      cur = cur + (Math.sin(i + seed) * (basePrice * 0.015)) + (dailyChange * basePrice * 0.0005);
      chartPrices.push(cur);
    }
    chartPrices.push(basePrice); // current price
    setChartPoints(chartPrices);

    // Run AI recommender simulation logic matching Python class
    let techScore = 50;
    if (basePrice > mockTechnical.ema.ema_200) techScore += 10; else techScore -= 10;
    if (basePrice > mockTechnical.ema.ema_50) techScore += 5; else techScore -= 5;
    if (basePrice > mockTechnical.ema.ema_20) techScore += 5; else techScore -= 5;
    if (basePrice > mockTechnical.ema.ema_9) techScore += 5; else techScore -= 5;
    
    if (mockTechnical.ema.ema_9 > mockTechnical.ema.ema_20 && mockTechnical.ema.ema_20 > mockTechnical.ema.ema_50) {
      techScore += 10;
    }
    if (mockTechnical.rsi > 60) techScore += 10;
    if (mockTechnical.rsi < 40) techScore -= 10;
    if (mockTechnical.macd.trend === 'Bullish') techScore += 10; else techScore -= 10;
    if (mockTechnical.supertrend.signal === 'Buy') techScore += 10; else techScore -= 10;
    if (mockTechnical.ichimoku.cloud_position.includes('Bullish')) techScore += 10; else techScore -= 10;
    techScore = Math.min(100, Math.max(0, techScore));

    let fundScore = 50;
    if (mockFundamentals.pe_ratio <= 25) fundScore += 10; else fundScore -= 10;
    if (mockFundamentals.roe >= 15) fundScore += 15; else fundScore -= 10;
    if (mockFundamentals.roce >= 15) fundScore += 10;
    if (mockFundamentals.debt_to_equity < 0.5) fundScore += 15; else fundScore -= 15;
    fundScore = Math.min(100, Math.max(0, fundScore));

    const overallScore = techScore * 0.3 + fundScore * 0.2 + 50 * 0.15 + 50 * 0.10 + 55 * 0.15 + 55 * 0.10;

    let recommendation: RecommendationResult['recommendation'] = 'Hold';
    if (overallScore >= 75) recommendation = 'Strong Buy';
    else if (overallScore >= 60) recommendation = 'Buy';
    else if (overallScore >= 40) recommendation = 'Hold';
    else if (overallScore >= 25) recommendation = 'Sell';
    else recommendation = 'Strong Sell';

    const isBuy = overallScore >= 50;
    const stop_loss = isBuy ? basePrice - (1.5 * atrVal) : basePrice + (1.5 * atrVal);
    const targets = isBuy ? {
      target_1: basePrice + (1.5 * atrVal),
      target_2: basePrice + (3.0 * atrVal),
      target_3: basePrice + (5.0 * atrVal),
    } : {
      target_1: basePrice - (1.5 * atrVal),
      target_2: basePrice - (3.0 * atrVal),
      target_3: basePrice - (5.0 * atrVal),
    };

    const risk = Math.abs(basePrice - stop_loss);
    const reward = Math.abs(targets.target_1 - basePrice);
    const rrr = risk > 0 ? reward / risk : 0;

    const riskPerShare = Math.abs(basePrice - stop_loss);
    const positionSize = riskPerShare > 0 ? (1000 / riskPerShare) * basePrice / 100000 * 100 : 0;

    let strategy = "Neutral Consolidation";
    if (fundScore >= 65 && techScore >= 65) strategy = "Growth & Momentum Buy (Long Term)";
    else if (fundScore >= 65 && techScore < 45) strategy = "Value Buy / Capital Accumulation";
    else if (fundScore < 45 && techScore >= 65) strategy = "Short-Term Swing / Momentum Trade";
    else if (fundScore < 45 && techScore < 45) strategy = "Avoid / Exit / Short Position";

    let reasons: string[] = [];
    if (techScore >= 60) reasons.push("strong bullish momentum indicated by moving averages");
    else if (techScore < 40) reasons.push("bearish technical setup suggesting correction");
    if (fundScore >= 60) reasons.push("healthy balance sheet metrics and return ratios");
    else if (fundScore < 40) reasons.push("elevated valuations and high leverage");

    const explanation = `AI Recommender generates a '${recommendation}' rating with an overall confidence score of ${overallScore.toFixed(1)}/100. This is driven by ` + 
      (reasons.length > 0 ? reasons.join(', and ') : "neutral layouts across technical and fundamental layers") + ".";

    setRecommender({
      recommendation,
      confidence: Math.round(overallScore),
      best_strategy: strategy,
      entry_price: basePrice,
      stop_loss,
      targets,
      rrr,
      position_size: parseFloat(Math.min(20, positionSize).toFixed(2)),
      risk_level: (atrVal / basePrice) < 0.015 ? 'Low' : (atrVal / basePrice) < 0.03 ? 'Medium' : 'High',
      volatility: parseFloat(((atrVal / basePrice) * 1000).toFixed(1)),
      explanation,
    });
  };

  const getRecColor = (rec: string) => {
    if (rec.includes("Buy")) return "text-emerald-400";
    if (rec.includes("Sell")) return "text-rose-400";
    return "text-amber-400";
  };

  const getRecBg = (rec: string) => {
    if (rec.includes("Buy")) return "bg-emerald-500/10 border-emerald-500/20";
    if (rec.includes("Sell")) return "bg-rose-500/10 border-rose-500/20";
    return "bg-amber-500/10 border-amber-500/20";
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <Link href="/dashboard" className="text-xl px-2 py-1 bg-slate-800/80 hover:bg-slate-700 rounded-xl transition">
            ←
          </Link>
          <div>
            <h2 className="text-2xl font-black flex items-center space-x-2 text-white">
              <span>{symbol}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 uppercase">NSE</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Comprehensive real-time technical & fundamental scanning dashboard.</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <input 
            type="text"
            placeholder="Enter Stock Symbol (e.g. INFY)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            className="w-48 px-4 py-2 rounded-xl bg-[#0e1322] border border-[rgba(255,255,255,0.06)] text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 text-xs font-bold uppercase"
          />
          <button 
            onClick={runAnalysis}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold tracking-wider uppercase transition shadow-md shadow-indigo-600/20"
          >
            Scan Ticker
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns - Chart & Technical Details */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Main Visual interactive Chart */}
          <div className="glass-panel p-6 rounded-2xl relative overflow-hidden bg-[#0c1221]/90">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-extrabold">Price Chart (20 Days Trend)</span>
                <div className="flex items-baseline space-x-3 mt-1">
                  <h3 className="text-3xl font-black">₹{price.toFixed(2)}</h3>
                  <span className={`text-sm font-bold ${change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
                  </span>
                </div>
              </div>
              <div className="flex space-x-2 bg-[#090d16] p-1 rounded-xl border border-[rgba(255,255,255,0.04)]">
                <button 
                  onClick={() => setToggleEMA(!toggleEMA)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition ${toggleEMA ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  EMA
                </button>
                <button 
                  onClick={() => setToggleBB(!toggleBB)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition ${toggleBB ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  B-Bands
                </button>
                <button 
                  onClick={() => setToggleST(!toggleST)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition ${toggleST ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  Supertrend
                </button>
              </div>
            </div>

            {/* SVG Interactive Line Chart */}
            <div className="h-64 w-full bg-[#080d16]/50 rounded-xl relative overflow-hidden flex items-end">
              <svg className="w-full h-full p-2" viewBox="0 0 500 200" preserveAspectRatio="none">
                {/* Grid Lines */}
                <line x1="0" y1="50" x2="500" y2="50" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                <line x1="0" y1="100" x2="500" y2="100" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                <line x1="0" y1="150" x2="500" y2="150" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />

                {/* Draw Bollinger Bands Overlay */}
                {toggleBB && technical && (
                  <>
                    <path
                      fill="rgba(99, 102, 241, 0.02)"
                      d={`M ${chartPoints.map((_, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const upper = technical.bollinger_bands.upper;
                        const y = 200 - ((upper - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')} L ${chartPoints.map((_, idx) => {
                        const index = chartPoints.length - 1 - idx;
                        const x = (index / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const lower = technical.bollinger_bands.lower;
                        const y = 200 - ((lower - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')} Z`}
                    />
                    <polyline
                      fill="none"
                      stroke="rgba(99, 102, 241, 0.2)"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      points={chartPoints.map((_, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const upper = technical.bollinger_bands.upper;
                        const y = 200 - ((upper - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')}
                    />
                    <polyline
                      fill="none"
                      stroke="rgba(99, 102, 241, 0.2)"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      points={chartPoints.map((_, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const lower = technical.bollinger_bands.lower;
                        const y = 200 - ((lower - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')}
                    />
                  </>
                )}

                {/* Draw EMA overlays */}
                {toggleEMA && technical && (
                  <>
                    <polyline
                      fill="none"
                      stroke="rgba(245, 158, 11, 0.4)"
                      strokeWidth="1.5"
                      points={chartPoints.map((val, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const emaVal = val * 0.992; // simulated offset for sparkline
                        const y = 200 - ((emaVal - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')}
                    />
                    <polyline
                      fill="none"
                      stroke="rgba(99, 102, 241, 0.4)"
                      strokeWidth="1.5"
                      points={chartPoints.map((val, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 500;
                        const min = Math.min(...chartPoints) * 0.98;
                        const max = Math.max(...chartPoints) * 1.02;
                        const spread = max - min;
                        const emaVal = val * 0.98; 
                        const y = 200 - ((emaVal - min) / spread) * 180 - 10;
                        return `${x},${y}`;
                      }).join(' ')}
                    />
                  </>
                )}

                {/* Draw Supertrend */}
                {toggleST && technical && (
                  <polyline
                    fill="none"
                    stroke={technical.supertrend.signal === 'Buy' ? "rgba(16, 185, 129, 0.5)" : "rgba(244, 63, 94, 0.5)"}
                    strokeWidth="2"
                    points={chartPoints.map((val, idx) => {
                      const x = (idx / (chartPoints.length - 1)) * 500;
                      const min = Math.min(...chartPoints) * 0.98;
                      const max = Math.max(...chartPoints) * 1.02;
                      const spread = max - min;
                      const stVal = technical.supertrend.signal === 'Buy' ? val * 0.96 : val * 1.04;
                      const y = 200 - ((stVal - min) / spread) * 180 - 10;
                      return `${x},${y}`;
                    }).join(' ')}
                  />
                )}

                {/* Primary Price Line */}
                <path
                  fill="url(#chartGradient)"
                  d={`M 0,200 L ${chartPoints.map((val, idx) => {
                    const x = (idx / (chartPoints.length - 1)) * 500;
                    const min = Math.min(...chartPoints) * 0.98;
                    const max = Math.max(...chartPoints) * 1.02;
                    const spread = max - min;
                    const y = 200 - ((val - min) / spread) * 180 - 10;
                    return `${x},${y}`;
                  }).join(' L ')} L 500,200 Z`}
                />
                <polyline
                  fill="none"
                  stroke={change >= 0 ? "#10b981" : "#f43f5e"}
                  strokeWidth="3"
                  points={chartPoints.map((val, idx) => {
                    const x = (idx / (chartPoints.length - 1)) * 500;
                    const min = Math.min(...chartPoints) * 0.98;
                    const max = Math.max(...chartPoints) * 1.02;
                    const spread = max - min;
                    const y = 200 - ((val - min) / spread) * 180 - 10;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* Definitions */}
                <defs>
                  <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={change >= 0 ? "#10b981" : "#f43f5e"} stopOpacity="0.12" />
                    <stop offset="100%" stopColor={change >= 0 ? "#10b981" : "#f43f5e"} stopOpacity="0.00" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            
            <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2 px-2">
              <span>20 Days Ago</span>
              <span>10 Days Ago</span>
              <span>Today (LTP)</span>
            </div>
          </div>

          {/* Details / Metric Tabs */}
          <div className="glass-panel p-6 rounded-2xl bg-[#0c1221]/90">
            <div className="flex border-b border-[rgba(255,255,255,0.06)] mb-6">
              <button 
                onClick={() => setActiveTab('technical')}
                className={`pb-4 px-4 font-bold text-xs uppercase tracking-wider transition ${activeTab === 'technical' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Technical Stats
              </button>
              <button 
                onClick={() => setActiveTab('fundamental')}
                className={`pb-4 px-4 font-bold text-xs uppercase tracking-wider transition ${activeTab === 'fundamental' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Fundamentals
              </button>
              <button 
                onClick={() => setActiveTab('volume')}
                className={`pb-4 px-4 font-bold text-xs uppercase tracking-wider transition ${activeTab === 'volume' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Volume & Option Chain
              </button>
            </div>

            {/* Tab: Technical indicators */}
            {activeTab === 'technical' && technical && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">RSI (14)</p>
                  <p className="text-lg font-black text-white mt-1">{technical.rsi.toFixed(1)}</p>
                  <span className={`text-[10px] ${technical.rsi > 70 ? 'text-rose-400' : technical.rsi < 30 ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {technical.rsi > 70 ? 'Overbought' : technical.rsi < 30 ? 'Oversold' : 'Neutral'}
                  </span>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">ADX Trend Strength</p>
                  <p className="text-lg font-black text-white mt-1">{technical.adx.toFixed(1)}</p>
                  <span className="text-[10px] text-indigo-400">
                    {technical.adx > 25 ? 'Strong Trend' : 'Weak/Rangebound'}
                  </span>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">MACD Trend</p>
                  <p className="text-lg font-black text-white mt-1">{technical.macd.trend}</p>
                  <span className="text-[10px] text-slate-500">
                    Hist: {technical.macd.histogram.toFixed(2)}
                  </span>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Ichimoku Cloud</p>
                  <p className="text-xs font-black text-white mt-2 truncate">{technical.ichimoku.cloud_position}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Pivot Zone</p>
                  <p className="text-xs font-black text-white mt-2 truncate">{technical.pivots.position}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Supertrend Signal</p>
                  <p className={`text-lg font-black mt-1 ${technical.supertrend.signal === 'Buy' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {technical.supertrend.signal}
                  </p>
                  <span className="text-[10px] text-slate-500">₹{technical.supertrend.value.toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* Tab: Fundamentals */}
            {activeTab === 'fundamental' && fundamentals && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Market Capitalization</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.market_cap}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">P/E Ratio (Trailing)</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.pe_ratio.toFixed(2)}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">EPS (Trailing INR)</p>
                  <p className="text-sm font-black text-white mt-1.5">₹{fundamentals.eps.toFixed(2)}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Return on Equity (ROE)</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.roe.toFixed(1)}%</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">ROCE</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.roce.toFixed(1)}%</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Debt to Equity Ratio</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.debt_to_equity.toFixed(2)}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Promoter Holding</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.promoter_holding.toFixed(1)}%</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">FII Holding</p>
                  <p className="text-sm font-black text-white mt-1.5">{fundamentals.fii_holding.toFixed(1)}%</p>
                </div>
              </div>
            )}

            {/* Tab: Options analysis */}
            {activeTab === 'volume' && technical && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Put Call Ratio (PCR)</p>
                  <p className="text-sm font-black text-white mt-1.5">0.86</p>
                  <span className="text-[9px] text-emerald-400">Bullish Accumulation</span>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">Max Pain Strike</p>
                  <p className="text-sm font-black text-white mt-1.5">₹{(price * 0.99).toFixed(0)}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">VWAP (Daily)</p>
                  <p className="text-sm font-black text-white mt-1.5">₹{technical.vwap.toFixed(2)}</p>
                </div>
                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)]">
                  <p className="text-[10px] text-slate-400 uppercase">ATR Volatility</p>
                  <p className="text-sm font-black text-white mt-1.5">₹{technical.atr.toFixed(2)}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - AI Recommender card */}
        {recommender && (
          <div className="space-y-6">
            
            {/* Recommendation glowing card */}
            <div className={`glass-panel p-6 rounded-2xl border relative overflow-hidden bg-[#0c1221]/90 ${getRecBg(recommender.recommendation)}`}>
              
              <div className="border-b border-[rgba(255,255,255,0.06)] pb-4 mb-5">
                <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black">AI Recommendations Report</span>
                <div className="flex items-center justify-between mt-1">
                  <h3 className={`text-2xl font-black ${getRecColor(recommender.recommendation)}`}>
                    {recommender.recommendation}
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Confidence: {recommender.confidence}%
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Best Execution Strategy</p>
                  <p className="text-sm font-extrabold text-white mt-0.5">{recommender.best_strategy}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 py-2 border-y border-[rgba(255,255,255,0.04)]">
                  <div>
                    <p className="text-[9px] text-slate-400 uppercase tracking-wider">Suggested Entry</p>
                    <p className="text-sm font-black text-white mt-0.5">₹{recommender.entry_price.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-slate-400 uppercase tracking-wider">Stop Loss</p>
                    <p className="text-sm font-black text-rose-400 mt-0.5">₹{recommender.stop_loss.toFixed(2)}</p>
                  </div>
                </div>

                <div className="bg-[#090d16] p-4 rounded-xl border border-[rgba(255,255,255,0.03)] space-y-2">
                  <p className="text-[10px] text-indigo-400 uppercase tracking-wider font-bold">Target Levels</p>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Target 1 (Conservative)</span>
                    <span className="font-bold text-emerald-400">₹{recommender.targets.target_1.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Target 2 (Moderate)</span>
                    <span className="font-bold text-emerald-400">₹{recommender.targets.target_2.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Target 3 (Agressive)</span>
                    <span className="font-bold text-emerald-400">₹{recommender.targets.target_3.toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#090d16]/60 p-3 rounded-lg border border-[rgba(255,255,255,0.03)]">
                    <p className="text-[9px] text-slate-400 uppercase">Risk Reward Ratio</p>
                    <p className="text-xs font-black text-white mt-0.5">1 : {recommender.rrr.toFixed(2)}</p>
                  </div>
                  <div className="bg-[#090d16]/60 p-3 rounded-lg border border-[rgba(255,255,255,0.03)]">
                    <p className="text-[9px] text-slate-400 uppercase">Suggested Sizing</p>
                    <p className="text-xs font-black text-white mt-0.5">{recommender.position_size}% Portfolio</p>
                  </div>
                </div>

                <div className="pt-2">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">AI Explanation</p>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{recommender.explanation}</p>
                </div>
              </div>
            </div>

            {/* Pattern patterns summary */}
            {patterns && (
              <div className="glass-panel p-6 rounded-2xl bg-[#0c1221]/90 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center space-x-2">
                  <span>🕯️</span>
                  <span>Candlestick & Chart Patterns</span>
                </h4>
                
                <div className="space-y-2">
                  {patterns.candlestick.map((pat, idx) => (
                    <div key={idx} className="flex justify-between items-center py-2 border-b border-[rgba(255,255,255,0.03)] last:border-0">
                      <div>
                        <p className="text-xs font-bold text-white">{pat.name}</p>
                        <p className="text-[9px] text-slate-400">Reliability: {pat.reliability}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${pat.type === 'Bullish' ? 'bg-emerald-500/10 text-emerald-400' : pat.type === 'Bearish' ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-400'}`}>
                        {pat.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
