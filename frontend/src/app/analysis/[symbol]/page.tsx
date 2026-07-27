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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-2 text-white">Candlestick Patterns</h3>
              <p className="text-xs text-slate-400">Highlights Hammer, Engulfing, and Doji patterns detected in historical charts.</p>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2 text-white">Chart Geometry</h3>
              <p className="text-xs text-slate-400">Detects Double Tops/Bottoms, Flags, and Cup & Handles consolidations.</p>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
