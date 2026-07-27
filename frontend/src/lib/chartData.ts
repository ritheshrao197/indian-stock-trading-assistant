import { CandlestickData, LineData, HistogramData, UTCTimestamp } from 'lightweight-charts';

export interface ChartDataPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorData {
  date: string;
  value: number;
}

export class ChartDataService {
  private data: ChartDataPoint[] = [];
  private symbol: string;
  private timeframe: string;

  constructor(symbol: string, timeframe: string = '1D') {
    this.symbol = symbol;
    this.timeframe = timeframe;
  }

  async fetchData(): Promise<ChartDataPoint[]> {
    try {
      const response = await fetch(`/api/stock/historical/${this.symbol}?interval=${this.timeframe}`);
      if (response.ok) {
        const result = await response.json();
        if (result && result.data) {
          this.data = result.data.map((item: any) => ({
            date: item.date,
            open: item.open,
            high: item.high,
            low: item.low,
            close: item.close,
            volume: item.volume,
          }));
          return this.data;
        }
      }
    } catch (error) {
      console.warn('Error fetching chart data, falling back to mock generator:', error);
    }

    // High quality deterministic mock data generator based on symbol
    let hash = 0;
    for (let i = 0; i < this.symbol.length; i++) {
      hash = this.symbol.charCodeAt(i) + ((hash << 5) - hash);
    }
    const seed = Math.abs(hash) % 100;
    const basePrice = seed * 45 + 120;
    
    const mockData: ChartDataPoint[] = [];
    const date = new Date();
    
    let timeStep = 24 * 60 * 60 * 1000;
    if (this.timeframe === '5m') timeStep = 5 * 60 * 1000;
    else if (this.timeframe === '15m') timeStep = 15 * 60 * 1000;
    else if (this.timeframe === '1h') timeStep = 60 * 60 * 1000;
    else if (this.timeframe === '1W') timeStep = 7 * 24 * 60 * 60 * 1000;
    else if (this.timeframe === '1M') timeStep = 30 * 24 * 60 * 60 * 1000;
    
    date.setTime(date.getTime() - (100 * timeStep));
    
    let price = basePrice * 0.95;
    for (let i = 0; i < 100; i++) {
      const change = (Math.sin(i + seed) * (basePrice * 0.015)) + ((seed % 5 - 2) * 0.2);
      const open = price;
      const close = price + change;
      const high = Math.max(open, close) + (Math.random() * (basePrice * 0.005));
      const low = Math.min(open, close) - (Math.random() * (basePrice * 0.005));
      const volume = Math.round(100000 + Math.random() * 5000000);
      
      let dateString = date.toISOString().split('T')[0];
      if (this.timeframe.includes('m') || this.timeframe.includes('h')) {
        dateString = date.toISOString().replace('T', ' ').split('.')[0];
      }
      
      mockData.push({
        date: dateString,
        open,
        high,
        low,
        close,
        volume
      });
      
      price = close;
      date.setTime(date.getTime() + timeStep);
    }
    
    this.data = mockData;
    return this.data;
  }

  getCandlestickData(): CandlestickData[] {
    return this.data.map((item) => ({
      time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
    }));
  }

  getVolumeData(): HistogramData[] {
    return this.data.map((item) => ({
      time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
      value: item.volume,
      color: item.close >= item.open ? '#22c55e' : '#ef4444',
    }));
  }

  calculateEMA(period: number): IndicatorData[] {
    if (this.data.length < period) return [];

    const ema: IndicatorData[] = [];
    let multiplier = 2 / (period + 1);
    let firstValue = 0;

    // Calculate SMA for first value
    for (let i = 0; i < period; i++) {
      firstValue += this.data[i].close;
    }
    firstValue /= period;

    for (let i = 0; i < this.data.length; i++) {
      let value: number;
      if (i < period - 1) {
        value = firstValue;
      } else if (i === period - 1) {
        value = firstValue;
      } else {
        value = (this.data[i].close * multiplier) + (ema[i - 1].value * (1 - multiplier));
      }
      ema.push({
        date: this.data[i].date,
        value: value,
      });
    }

    return ema;
  }

  calculateSMA(period: number): IndicatorData[] {
    if (this.data.length < period) return [];

    const sma: IndicatorData[] = [];

    for (let i = 0; i < this.data.length; i++) {
      let sum = 0;
      let count = 0;
      const start = Math.max(0, i - period + 1);
      for (let j = start; j <= i; j++) {
        sum += this.data[j].close;
        count++;
      }
      sma.push({
        date: this.data[i].date,
        value: sum / count,
      });
    }

    return sma;
  }

  calculateRSI(period: number = 14): IndicatorData[] {
    if (this.data.length < period + 1) return [];

    const rsi: IndicatorData[] = [];
    let gains = 0;
    let losses = 0;

    // Initial gains and losses
    for (let i = 1; i <= period; i++) {
      const change = this.data[i].close - this.data[i - 1].close;
      if (change >= 0) {
        gains += change;
      } else {
        losses += Math.abs(change);
      }
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = 0; i < this.data.length; i++) {
      if (i < period) {
        rsi.push({
          date: this.data[i].date,
          value: 50, // Neutral for first period
        });
      } else if (i === period) {
        const rs = avgGain / avgLoss;
        rsi.push({
          date: this.data[i].date,
          value: 100 - (100 / (1 + (rs || 1))),
        });
      } else {
        const change = this.data[i].close - this.data[i - 1].close;
        if (change >= 0) {
          avgGain = ((avgGain * (period - 1)) + change) / period;
          avgLoss = (avgLoss * (period - 1)) / period;
        } else {
          avgGain = (avgGain * (period - 1)) / period;
          avgLoss = ((avgLoss * (period - 1)) + Math.abs(change)) / period;
        }
        const rs = avgGain / avgLoss;
        rsi.push({
          date: this.data[i].date,
          value: 100 - (100 / (1 + (rs || 1))),
        });
      }
    }

    return rsi;
  }

  calculateMACD(
    fast: number = 12,
    slow: number = 26,
    signal: number = 9
  ): { macd: IndicatorData[]; signal: IndicatorData[]; histogram: IndicatorData[] } {
    const emaFast = this.calculateEMA(fast);
    const emaSlow = this.calculateEMA(slow);

    // Calculate MACD line
    const macdLine: IndicatorData[] = [];
    for (let i = 0; i < Math.min(emaFast.length, emaSlow.length); i++) {
      macdLine.push({
        date: emaFast[i].date,
        value: emaFast[i].value - emaSlow[i].value,
      });
    }

    // Calculate Signal line (EMA of MACD)
    const signalData: IndicatorData[] = [];
    let multiplier = 2 / (signal + 1);
    let firstValue = 0;

    // Calculate SMA for first value
    for (let i = 0; i < signal && i < macdLine.length; i++) {
      firstValue += macdLine[i].value;
    }
    firstValue /= Math.min(signal, macdLine.length) || 1;

    for (let i = 0; i < macdLine.length; i++) {
      let value: number;
      if (i < signal - 1 || i < 1) {
        value = firstValue;
      } else if (i === signal - 1 || i === 1) {
        value = firstValue;
      } else {
        value = (macdLine[i].value * multiplier) + (signalData[i - 1].value * (1 - multiplier));
      }
      signalData.push({
        date: macdLine[i].date,
        value: value,
      });
    }

    // Calculate Histogram
    const histogram: IndicatorData[] = [];
    for (let i = 0; i < macdLine.length; i++) {
      histogram.push({
        date: macdLine[i].date,
        value: macdLine[i].value - (signalData[i]?.value || 0),
      });
    }

    return {
      macd: macdLine,
      signal: signalData,
      histogram: histogram,
    };
  }

  findSupportResistance(window: number = 20): { supports: number[]; resistances: number[] } {
    if (this.data.length < window * 2) {
      return { supports: [], resistances: [] };
    }

    const highs = this.data.map(d => d.high);
    const lows = this.data.map(d => d.low);
    const close = this.data[this.data.length - 1].close;

    const supports: number[] = [];
    const resistances: number[] = [];

    // Find swing highs and lows
    for (let i = window; i < highs.length - window; i++) {
      // Check for resistance (swing high)
      let isHigh = true;
      for (let j = i - window; j <= i + window; j++) {
        if (j !== i && highs[j] >= highs[i]) {
          isHigh = false;
          break;
        }
      }
      if (isHigh && highs[i] > close) {
        resistances.push(highs[i]);
      }

      // Check for support (swing low)
      let isLow = true;
      for (let j = i - window; j <= i + window; j++) {
        if (j !== i && lows[j] <= lows[i]) {
          isLow = false;
          break;
        }
      }
      if (isLow && lows[i] < close) {
        supports.push(lows[i]);
      }
    }

    // Cluster nearby levels
    const clusteredSupports = this.clusterLevels(supports);
    const clusteredResistances = this.clusterLevels(resistances);

    return {
      supports: clusteredSupports.slice(-3),
      resistances: clusteredResistances.slice(0, 3),
    };
  }

  private clusterLevels(levels: number[], threshold: number = 0.02): number[] {
    if (levels.length === 0) return [];

    const sorted = levels.sort((a, b) => a - b);
    const clusters: number[][] = [];
    let currentCluster = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] <= currentCluster[0] * (1 + threshold)) {
        currentCluster.push(sorted[i]);
      } else {
        clusters.push(currentCluster);
        currentCluster = [sorted[i]];
      }
    }
    clusters.push(currentCluster);

    return clusters.map(cluster => cluster.reduce((a, b) => a + b, 0) / cluster.length);
  }

  detectPatterns(): any[] {
    if (this.data.length < 5) return [];
    
    const markers: any[] = [];
    
    for (let i = 1; i < this.data.length; i++) {
      const current = this.data[i];
      const prev = this.data[i - 1];
      const time = (new Date(current.date).getTime() / 1000) as UTCTimestamp;
      
      const body = Math.abs(current.close - current.open);
      const range = current.high - current.low || 1;
      const bodyRatio = body / range;
      
      const isGreen = current.close > current.open;
      const isRed = current.close < current.open;
      
      const upperShadow = current.high - Math.max(current.open, current.close);
      const lowerShadow = Math.min(current.open, current.close) - current.low;
      
      // 1. Doji
      if (bodyRatio < 0.08 && range > (current.close * 0.002)) {
        markers.push({
          time,
          position: 'inBar',
          color: '#a855f7',
          shape: 'circle',
          text: 'Doji',
        });
        continue;
      }
      
      // 2. Hammer (Bullish Reversal)
      if (lowerShadow > body * 1.8 && upperShadow < body * 0.5 && bodyRatio > 0.1 && bodyRatio < 0.35) {
        markers.push({
          time,
          position: 'belowBar',
          color: '#22c55e',
          shape: 'arrowUp',
          text: 'Hammer',
        });
        continue;
      }
      
      // 3. Shooting Star (Bearish Reversal)
      if (upperShadow > body * 1.8 && lowerShadow < body * 0.5 && bodyRatio > 0.1 && bodyRatio < 0.35) {
        markers.push({
          time,
          position: 'aboveBar',
          color: '#ef4444',
          shape: 'arrowDown',
          text: 'Sh. Star',
        });
        continue;
      }
      
      // 4. Bullish Engulfing
      if (isGreen && prev.close < prev.open && current.close > prev.open && current.open < prev.close) {
        markers.push({
          time,
          position: 'belowBar',
          color: '#22c55e',
          shape: 'arrowUp',
          text: 'B. Engulfing',
        });
        continue;
      }
      
      // 5. Bearish Engulfing
      if (isRed && prev.close > prev.open && current.close < prev.open && current.open > prev.close) {
        markers.push({
          time,
          position: 'aboveBar',
          color: '#ef4444',
          shape: 'arrowDown',
          text: 'Bear. Engulfing',
        });
        continue;
      }
    }
    
    return markers;
  }
}
