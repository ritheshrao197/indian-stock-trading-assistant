'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { TradingViewChart } from '@/components/TradingViewChart';
import { useChartData } from '@/hooks/useChartData';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function StockAnalysisPage() {
  const params = useParams();
  const symbol = (params.symbol as string) || "RELIANCE";
  const [timeframe, setTimeframe] = useState('1D');
  const { data, loading, indicators, refresh } = useChartData(symbol, timeframe);

  const handleTimeframeChange = (tf: string) => {
    setTimeframe(tf);
    refresh();
  };

  return (
    <div className="container mx-auto p-4 space-y-4">
      <Tabs defaultValue="chart" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="chart">Chart</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
          <TabsTrigger value="indicators">Indicators</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
        </TabsList>

        <TabsContent value="chart">
          <TradingViewChart
            symbol={symbol}
            data={data}
            indicators={{
              ema: indicators?.ema?.[0] || { period: 9, color: '#f59e0b', data: [] },
              sma: indicators?.sma?.[0] || { period: 20, color: '#8b5cf6', data: [] },
              rsi: indicators?.rsi || { data: [] },
              macd: indicators?.macd || { histogram: [], signal: [], macd: [] },
              support: indicators?.supportResistance?.supports || [],
              resistance: indicators?.supportResistance?.resistances || [],
              patterns: indicators?.patterns || [],
            }}
            onTimeframeChange={handleTimeframeChange}
          />
        </TabsContent>
 
        <TabsContent value="analysis">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-2 text-white">Technical Analysis</h3>
              <p className="text-xs text-slate-400">AI scanning reveals major supports and trend direction metrics.</p>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2 text-white">Fundamental Analysis</h3>
              <p className="text-xs text-slate-400">Balance sheet return metrics (ROE, ROCE) and valuation metrics.</p>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2 text-white">Volume Analysis</h3>
              <p className="text-xs text-slate-400">Institutional smart money profile and Put Call Ratio indicators.</p>
            </Card>
          </div>
        </TabsContent>
 
        <TabsContent value="indicators">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-1 text-white">RSI (Relative Strength Index)</h3>
              <p className="text-xs text-slate-400">Measures momentum of price changes to determine overbought/oversold levels.</p>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-1 text-white">MACD</h3>
              <p className="text-xs text-slate-400">Trend-following momentum indicator showing the relationship between two EMAs.</p>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-1 text-white">Bollinger Bands</h3>
              <p className="text-xs text-slate-400">Measures price volatility and identifies potential trend reversals.</p>
            </Card>
          </div>
        </TabsContent>
 
        <TabsContent value="patterns">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 p-6 bg-[#090d18] border border-[rgba(255,255,255,0.04)]">
              <h3 className="font-extrabold text-base mb-4 text-white">Live Detected Candlestick Patterns</h3>
              {indicators?.patterns && indicators.patterns.length > 0 ? (
                <div className="overflow-y-auto max-h-[350px] pr-2">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400 pb-2">
                        <th className="py-2 font-black uppercase tracking-wider text-[10px]">Date</th>
                        <th className="py-2 font-black uppercase tracking-wider text-[10px]">Pattern</th>
                        <th className="py-2 font-black uppercase tracking-wider text-[10px]">Type</th>
                        <th className="py-2 font-black uppercase tracking-wider text-[10px]">Significance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {indicators.patterns.slice().reverse().map((p: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 text-slate-300">
                            {new Date(p.time * 1000).toLocaleDateString()}
                          </td>
                          <td className="py-3 text-white font-bold">{p.text}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded font-black text-[9px] ${p.shape === 'arrowUp' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : p.shape === 'arrowDown' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'}`}>
                              {p.shape === 'arrowUp' ? 'Bullish Reversal' : p.shape === 'arrowDown' ? 'Bearish Reversal' : 'Neutral'}
                            </span>
                          </td>
                          <td className="py-3 text-slate-400">
                            {p.text === 'Hammer' && 'Strong trend-reversal indicator from price lows.'}
                            {p.text === 'Sh. Star' && 'Bearish reversal indicator showing buying rejection.'}
                            {p.text === 'Doji' && 'Indicates heavy market indecision and pivot consolidation.'}
                            {p.text === 'B. Engulfing' && 'Strong buyers dominance engulfing the previous sellers.'}
                            {p.text === 'Bear. Engulfing' && 'Heavy distribution engulfing the previous buyers.'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No patterns detected on this timeframe range.</p>
              )}
            </Card>
            <Card className="p-6 bg-[#090d18] border border-[rgba(255,255,255,0.04)] flex flex-col space-y-4">
              <h3 className="font-extrabold text-base text-white">Pattern Recognition Guide</h3>
              <div className="space-y-4 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-emerald-400">🟢 Bullish Hammer / Engulfing</span>
                  <p className="text-slate-400 leading-relaxed">Signals that the bears are losing steam and institutional buyers are taking over. Highly effective near swing lows or supports.</p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-rose-400">🔴 Shooting Star / Bearish Engulfing</span>
                  <p className="text-slate-400 leading-relaxed">Indicates strong rejection of higher prices, as supply overwhelms demand. Watch for confirmations at resistance levels.</p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-purple-400">🟣 Doji Consolidation</span>
                  <p className="text-slate-400 leading-relaxed">Represents absolute equilibrium between supply and demand, typically preceding a major expansion breakout.</p>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
