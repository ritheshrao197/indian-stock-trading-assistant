import { useState, useEffect, useCallback } from 'react';
import { ChartDataService, ChartDataPoint } from '@/lib/chartData';

export function useChartData(symbol: string, timeframe: string = '1D') {
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [service, setService] = useState<ChartDataService | null>(null);

  const fetchData = useCallback(async () => {
    if (!symbol) return;

    setLoading(true);
    setError(null);

    try {
      const chartService = new ChartDataService(symbol, timeframe);
      const chartData = await chartService.fetchData();
      setData(chartData);
      setService(chartService);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch chart data');
    } finally {
      setLoading(false);
    }
  }, [symbol, timeframe]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh every minute for intraday data
  useEffect(() => {
    if (timeframe.includes('m')) {
      const interval = setInterval(fetchData, 60000);
      return () => clearInterval(interval);
    }
  }, [timeframe, fetchData]);

  const calculateIndicators = useCallback(() => {
    if (!service || data.length === 0) return {};

    const ema9 = service.calculateEMA(9);
    const ema20 = service.calculateEMA(20);
    const ema50 = service.calculateEMA(50);
    const sma20 = service.calculateSMA(20);
    const rsi = service.calculateRSI(14);
    const macd = service.calculateMACD(12, 26, 9);
    const supportResistance = service.findSupportResistance();
    const patterns = service.detectPatterns();

    return {
      ema: [
        { period: 9, color: '#f59e0b', data: ema9 },
        { period: 20, color: '#3b82f6', data: ema20 },
        { period: 50, color: '#ec4899', data: ema50 },
      ],
      sma: [{ period: 20, color: '#8b5cf6', data: sma20 }],
      rsi: { data: rsi },
      macd: macd,
      supportResistance: supportResistance,
      patterns: patterns,
    };
  }, [service, data]);

  return {
    data,
    loading,
    error,
    refresh: fetchData,
    indicators: calculateIndicators(),
  };
}
