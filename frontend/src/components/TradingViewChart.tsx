'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  createChart,
  ColorType,
  CandlestickData,
  IChartApi,
  ISeriesApi,
  LineData,
  HistogramData,
  Time,
  UTCTimestamp,
  LineStyle,
  LineSeries,
  HistogramSeries,
  AreaSeries,
  CandlestickSeries,
} from 'lightweight-charts';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  TrendingUp,
  TrendingDown,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Maximize2,
  Minimize2,
  Settings,
  AlertCircle,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TradingViewChartProps {
  symbol: string;
  data: any[];
  indicators?: {
    ema?: any;
    sma?: any;
    rsi?: any;
    macd?: any;
    volume?: any;
    support?: number[];
    resistance?: number[];
    patterns?: any[];
  };
  targets?: {
    target1?: number;
    stopLoss?: number;
  };
  className?: string;
  onTimeframeChange?: (timeframe: string) => void;
  onIndicatorToggle?: (indicator: string) => void;
  onDrawingToolSelect?: (tool: string) => void;
  onAlertSet?: (price: number) => void;
}

interface DrawingTool {
  id: string;
  name: string;
  icon: React.ReactNode;
  active: boolean;
}

export function TradingViewChart({
  symbol,
  data = [],
  indicators = {},
  targets = {},
  className,
  onTimeframeChange,
  onIndicatorToggle,
  onDrawingToolSelect,
  onAlertSet,
}: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const indicatorSeriesRef = useRef<{ [key: string]: ISeriesApi<any> }>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timeframe, setTimeframe] = useState('1D');
  const [visibleIndicators, setVisibleIndicators] = useState({
    ema: true,
    sma: false,
    rsi: false,
    macd: false,
    volume: true,
    support: true,
    resistance: true,
    patterns: true,
  });
  const [drawingTools, setDrawingTools] = useState<DrawingTool[]>([
    { id: 'trendline', name: 'Trend Line', icon: <ArrowUpRight size={16} />, active: false },
    { id: 'horizontal', name: 'Horizontal Line', icon: <div className="w-4 h-0.5 bg-current" />, active: false },
    { id: 'fibonacci', name: 'Fibonacci', icon: <div className="w-4 h-4 border border-current rounded" />, active: false },
    { id: 'annotation', name: 'Annotation', icon: <div className="w-4 h-4 border border-current rounded flex items-center justify-center text-[10px]">A</div>, active: false },
  ]);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<{ price: number; type: 'above' | 'below' }[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [chartType, setChartType] = useState<'candle' | 'line' | 'area'>('candle');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [crosshairPrice, setCrosshairPrice] = useState<number | null>(null);
  const [crosshairTime, setCrosshairTime] = useState<string | null>(null);

  // Timeframe options
  const timeframes = [
    { label: '1m', value: '1m' },
    { label: '5m', value: '5m' },
    { label: '15m', value: '15m' },
    { label: '1h', value: '1h' },
    { label: '4h', value: '4h' },
    { label: '1D', value: '1D' },
    { label: '1W', value: '1W' },
    { label: '1M', value: '1M' },
  ];

  // Update indicators
  const updateIndicators = useCallback((data: any[]) => {
    // Clear existing indicator series
    Object.values(indicatorSeriesRef.current).forEach(series => {
      if (series && chartRef.current) {
        try {
          chartRef.current.removeSeries(series);
        } catch (e) {
          console.warn("Failed to remove series:", e);
        }
      }
    });
    indicatorSeriesRef.current = {};

    if (!chartRef.current) return;

    // Add EMA
    if (indicators.ema && visibleIndicators.ema && indicators.ema.data && indicators.ema.data.length > 0) {
      const emaData: LineData[] = indicators.ema.data.map((item: any) => ({
        time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
        value: item.value,
      }));
      const emaSeries = chartRef.current.addSeries(LineSeries, {
        color: indicators.ema.color || '#f59e0b',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      emaSeries.setData(emaData);
      indicatorSeriesRef.current['ema'] = emaSeries;
    }

    // Add SMA
    if (indicators.sma && visibleIndicators.sma && indicators.sma.data && indicators.sma.data.length > 0) {
      const smaData: LineData[] = indicators.sma.data.map((item: any) => ({
        time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
        value: item.value,
      }));
      const smaSeries = chartRef.current.addSeries(LineSeries, {
        color: indicators.sma.color || '#3b82f6',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      smaSeries.setData(smaData);
      indicatorSeriesRef.current['sma'] = smaSeries;
    }

    // Add Support and Resistance lines
    if (visibleIndicators.support && indicators.support && data.length > 0) {
      indicators.support.forEach((level, index) => {
        const lineSeries = chartRef.current!.addSeries(LineSeries, {
          color: '#22c55e',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        const lineData: LineData[] = [
          { time: (new Date(data[0].date).getTime() / 1000) as UTCTimestamp, value: level },
          { time: (new Date(data[data.length - 1].date).getTime() / 1000) as UTCTimestamp, value: level },
        ];
        lineSeries.setData(lineData);
        indicatorSeriesRef.current[`support_${index}`] = lineSeries;
      });
    }

    if (visibleIndicators.resistance && indicators.resistance && data.length > 0) {
      indicators.resistance.forEach((level, index) => {
        const lineSeries = chartRef.current!.addSeries(LineSeries, {
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        const lineData: LineData[] = [
          { time: (new Date(data[0].date).getTime() / 1000) as UTCTimestamp, value: level },
          { time: (new Date(data[data.length - 1].date).getTime() / 1000) as UTCTimestamp, value: level },
        ];
        lineSeries.setData(lineData);
        indicatorSeriesRef.current[`resistance_${index}`] = lineSeries;
      });
    }

    // Add RSI in separate panel if enabled
    if (indicators.rsi && visibleIndicators.rsi && indicators.rsi.data && indicators.rsi.data.length > 0) {
      const rsiData: LineData[] = indicators.rsi.data.map((item: any) => ({
        time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
        value: item.value,
      }));
      const rsiSeries = chartRef.current.addSeries(LineSeries, {
        color: '#a855f7',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        priceScaleId: 'rsi',
      });
      chartRef.current.priceScale('rsi').applyOptions({
        scaleMargins: {
          top: 0.7,
          bottom: 0.1,
        },
      });
      rsiSeries.setData(rsiData);
      indicatorSeriesRef.current['rsi'] = rsiSeries;
    }

    // Add AI Prediction Target 1
    if (targets?.target1 && data.length > 0) {
      const targetLine = chartRef.current.addSeries(LineSeries, {
        color: '#10b981',
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const targetData: LineData[] = [
        { time: (new Date(data[0].date).getTime() / 1000) as UTCTimestamp, value: targets.target1 },
        { time: (new Date(data[data.length - 1].date).getTime() / 1000) as UTCTimestamp, value: targets.target1 },
      ];
      targetLine.setData(targetData);
      indicatorSeriesRef.current['ai_target1'] = targetLine;
    }

    // Add AI Prediction Stop Loss
    if (targets?.stopLoss && data.length > 0) {
      const stopLossLine = chartRef.current.addSeries(LineSeries, {
        color: '#ef4444',
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const stopLossData: LineData[] = [
        { time: (new Date(data[0].date).getTime() / 1000) as UTCTimestamp, value: targets.stopLoss },
        { time: (new Date(data[data.length - 1].date).getTime() / 1000) as UTCTimestamp, value: targets.stopLoss },
      ];
      stopLossLine.setData(stopLossData);
      indicatorSeriesRef.current['ai_stoploss'] = stopLossLine;
    }
  }, [indicators, visibleIndicators, targets, data]);

  // Update chart data
  const updateChartData = useCallback((newData: any[]) => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current) return;

    // Format volume data
    const volumeData: HistogramData[] = newData.map((item) => ({
      time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
      value: item.volume,
      color: item.close >= item.open ? '#22c55e' : '#ef4444',
    }));
    volumeSeriesRef.current.setData(volumeData);

    // Format and set main series data based on chartType
    if (chartType === 'candle') {
      const candleData: CandlestickData[] = newData.map((item) => ({
        time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }));
      candleSeriesRef.current.setData(candleData);
    } else {
      const lineData: LineData[] = newData.map((item) => ({
        time: (new Date(item.date).getTime() / 1000) as UTCTimestamp,
        value: item.close,
      }));
      candleSeriesRef.current.setData(lineData);
    }

    // Update indicators
    updateIndicators(newData);
  }, [updateIndicators, chartType]);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: 'Inter, sans-serif',
      },
      grid: {
        vertLines: { color: '#334155' },
        horzLines: { color: '#334155' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 600,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#334155',
      },
      rightPriceScale: {
        borderColor: '#334155',
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#475569',
          width: 1,
          style: 1,
          labelBackgroundColor: '#1e293b',
        },
        horzLine: {
          color: '#475569',
          width: 1,
          style: 1,
          labelBackgroundColor: '#1e293b',
        },
      },
    });

    chartRef.current = chart;

    // Create main series based on chartType
    let mainSeries;
    if (chartType === 'candle') {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderVisible: true,
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
        priceScaleId: 'right',
      });
    } else if (chartType === 'line') {
      mainSeries = chart.addSeries(LineSeries, {
        color: '#3b82f6',
        lineWidth: 2,
        priceScaleId: 'right',
      });
    } else { // area
      mainSeries = chart.addSeries(AreaSeries, {
        topColor: 'rgba(59, 130, 246, 0.4)',
        bottomColor: 'rgba(59, 130, 246, 0.0)',
        lineColor: '#3b82f6',
        lineWidth: 2,
        priceScaleId: 'right',
      });
    }
    candleSeriesRef.current = mainSeries;

    // Create volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#22c55e',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'volume',
      priceLineVisible: false,
    });
    chart.priceScale('volume').applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });
    volumeSeriesRef.current = volumeSeries;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: isFullscreen ? window.innerHeight - 100 : 600,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    // Set initial data
    if (data.length > 0) {
      updateChartData(data);
    }

    // Add crosshair move handler
    chart.subscribeCrosshairMove((param) => {
      if (param.time) {
        const data = param.seriesData.get(mainSeries) as any;
        if (data && data.close !== undefined) {
          setCrosshairPrice(data.close);
          setCrosshairTime(new Date(param.time as number * 1000).toLocaleString());
        }
      } else {
        setCrosshairPrice(null);
        setCrosshairTime(null);
      }
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      chartRef.current = null;
    };
  }, [isFullscreen, data, updateChartData, chartType]);

  // Apply candlestick patterns as markers
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (series && typeof (series as any).setMarkers === 'function') {
      try {
        if (visibleIndicators.patterns && indicators.patterns) {
          (series as any).setMarkers(indicators.patterns);
        } else {
          (series as any).setMarkers([]);
        }
      } catch (err) {
        console.warn("Failed to set markers on candlestick series:", err);
      }
    }
  }, [indicators.patterns, visibleIndicators.patterns, data]);

  // Handle timeframe change
  const handleTimeframeChange = (tf: string) => {
    setTimeframe(tf);
    if (onTimeframeChange) {
      onTimeframeChange(tf);
    }
  };

  // Handle indicator toggle
  const handleIndicatorToggle = (indicator: string) => {
    setVisibleIndicators(prev => ({
      ...prev,
      [indicator]: !prev[indicator as keyof typeof prev],
    }));
    if (onIndicatorToggle) {
      onIndicatorToggle(indicator);
    }
  };

  // Handle drawing tool selection
  const handleDrawingToolSelect = (toolId: string) => {
    setSelectedTool(prev => prev === toolId ? null : toolId);
    setDrawingTools(prev => prev.map(tool => ({
      ...tool,
      active: tool.id === toolId ? !tool.active : false,
    })));
    if (onDrawingToolSelect) {
      onDrawingToolSelect(toolId);
    }
  };

  // Handle fullscreen
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
    setTimeout(() => {
      if (chartRef.current && chartContainerRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: isFullscreen ? 600 : window.innerHeight - 100,
        });
      }
    }, 100);
  };

  // Handle zoom
  const handleZoom = (direction: 'in' | 'out') => {
    if (chartRef.current) {
      const newZoom = direction === 'in' ? zoomLevel * 0.8 : zoomLevel * 1.2;
      setZoomLevel(newZoom);
      // Zoom in/out by adjusting time scale
      const timeScale = chartRef.current.timeScale();
      const visibleRange = timeScale.getVisibleRange();
      if (visibleRange) {
        const to = visibleRange.to as number;
        const from = visibleRange.from as number;
        const diff = to - from;
        const center = (to + from) / 2;
        const newDiff = diff * (direction === 'in' ? 0.8 : 1.2);
        const newFrom = Math.max(0, center - newDiff / 2) as UTCTimestamp;
        const newTo = (center + newDiff / 2) as UTCTimestamp;
        timeScale.setVisibleRange({ from: newFrom, to: newTo });
      }
    }
  };

  // Handle alert
  const handleAlert = () => {
    if (crosshairPrice) {
      const newAlert = {
        price: crosshairPrice,
        type: 'above' as const,
      };
      setAlerts(prev => [...prev, newAlert]);
      if (onAlertSet) {
        onAlertSet(crosshairPrice);
      }
    }
  };

  // Get latest price and change
  const latestPrice = data.length > 0 ? data[data.length - 1].close : 0;
  const previousPrice = data.length > 1 ? data[data.length - 2].close : 0;
  const priceChange = latestPrice - previousPrice;
  const priceChangePercent = previousPrice > 0 ? (priceChange / previousPrice) * 100 : 0;
  const isPositive = priceChange >= 0;

  return (
    <Card className={cn("relative", className)}>
      {/* Chart Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-slate-700/50">
        <div className="flex items-center space-x-4">
          <div>
            <h2 className="text-xl font-bold text-white">{symbol}</h2>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-2xl font-bold">
                ₹{latestPrice.toFixed(2)}
              </span>
              <span className={cn(
                "flex items-center text-sm font-semibold",
                isPositive ? "text-green-500" : "text-red-500"
              )}>
                {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                {priceChange.toFixed(2)} ({priceChangePercent.toFixed(2)}%)
              </span>
            </div>
          </div>
          <Badge variant="outline" className="bg-slate-800">
            <Clock size={12} className="mr-1" />
            {timeframe}
          </Badge>
        </div>

        {/* Timeframe buttons */}
        <div className="flex items-center space-x-1">
          {timeframes.map((tf) => (
            <Button
              key={tf.value}
              variant={timeframe === tf.value ? "default" : "ghost"}
              size="sm"
              onClick={() => handleTimeframeChange(tf.value)}
              className={cn(
                "px-2 py-1 text-xs",
                timeframe === tf.value && "bg-indigo-600 hover:bg-indigo-500"
              )}
            >
              {tf.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Chart Container */}
      <div
        ref={chartContainerRef}
        className={cn(
          "relative",
          isFullscreen ? "fixed inset-0 z-50 bg-slate-900" : ""
        )}
        style={{ height: isFullscreen ? 'calc(100vh - 60px)' : '600px' }}
      >
        {/* Price Crosshair Display */}
        {crosshairPrice && (
          <div className="absolute top-4 right-4 bg-slate-800/90 backdrop-blur-sm p-3 rounded-lg border border-slate-700 pointer-events-none z-10">
            <div className="text-xs text-slate-400">{crosshairTime}</div>
            <div className="text-lg font-bold text-white">₹{crosshairPrice.toFixed(2)}</div>
          </div>
        )}

        {/* Chart Controls - Overlay */}
        <div className="absolute top-4 left-4 flex flex-col space-y-2 z-10">
          {/* Chart Type */}
          <div className="flex bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700 p-1">
            <Button
              variant="ghost"
              size="sm"
              className={cn("px-2 py-1", chartType === 'candle' && "bg-slate-700")}
              onClick={() => setChartType('candle')}
            >
              Candle
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("px-2 py-1", chartType === 'line' && "bg-slate-700")}
              onClick={() => setChartType('line')}
            >
              Line
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("px-2 py-1", chartType === 'area' && "bg-slate-700")}
              onClick={() => setChartType('area')}
            >
              Area
            </Button>
          </div>

          {/* Drawing Tools */}
          <div className="flex bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700 p-1">
            {drawingTools.map((tool) => (
              <Button
                key={tool.id}
                variant="ghost"
                size="sm"
                className={cn(
                  "px-2 py-1",
                  tool.active && "bg-slate-700 text-indigo-400"
                )}
                onClick={() => handleDrawingToolSelect(tool.id)}
              >
                {tool.icon}
              </Button>
            ))}
          </div>

          {/* Zoom Controls */}
          <div className="flex flex-col bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700 p-1">
            <Button
              variant="ghost"
              size="sm"
              className="px-2 py-1"
              onClick={() => handleZoom('in')}
            >
              <ZoomIn size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="px-2 py-1"
              onClick={() => handleZoom('out')}
            >
              <ZoomOut size={16} />
            </Button>
          </div>
        </div>

        {/* Right Controls */}
        <div className="absolute top-4 right-4 flex flex-col space-y-2 z-10">
          <Button
            variant="ghost"
            size="sm"
            className="bg-slate-800/90 backdrop-blur-sm border border-slate-700"
            onClick={() => setShowSettings(!showSettings)}
          >
            <Settings size={16} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-slate-800/90 backdrop-blur-sm border border-slate-700"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-slate-800/90 backdrop-blur-sm border border-slate-700"
            onClick={handleAlert}
            disabled={!crosshairPrice}
          >
            <Bell size={16} />
          </Button>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="absolute top-16 right-4 bg-slate-800/95 backdrop-blur-sm p-4 rounded-lg border border-slate-700 w-64 z-20 shadow-xl">
            <h4 className="text-sm font-semibold text-white mb-3">Indicators</h4>
            <div className="space-y-2">
              {Object.keys(visibleIndicators).map((key) => (
                <label key={key} className="flex items-center justify-between text-sm text-slate-300 cursor-pointer">
                  <span className="capitalize">{key}</span>
                  <input
                    type="checkbox"
                    checked={visibleIndicators[key as keyof typeof visibleIndicators]}
                    onChange={() => handleIndicatorToggle(key)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-800"
                  />
                </label>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700">
              <h4 className="text-sm font-semibold text-white mb-2">Alerts</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {alerts.map((alert, index) => (
                  <div key={index} className="flex items-center justify-between text-xs text-slate-300">
                    <span>₹{alert.price.toFixed(2)}</span>
                    <Badge variant="outline" className="bg-slate-700">
                      {alert.type}
                    </Badge>
                  </div>
                ))}
                {alerts.length === 0 && (
                  <p className="text-xs text-slate-500">No alerts set</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {data.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
              <p className="text-slate-400">Loading chart data...</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center space-x-4 text-xs text-slate-400">
          <span>O: {data.length > 0 ? data[data.length - 1].open.toFixed(2) : '-'}</span>
          <span>H: {data.length > 0 ? data[data.length - 1].high.toFixed(2) : '-'}</span>
          <span>L: {data.length > 0 ? data[data.length - 1].low.toFixed(2) : '-'}</span>
          <span>C: {data.length > 0 ? data[data.length - 1].close.toFixed(2) : '-'}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400">
            Volume: {data.length > 0 ? data[data.length - 1].volume.toLocaleString() : '-'}
          </span>
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => updateChartData(data)}>
            <RefreshCw size={12} className="mr-1" />
            Refresh
          </Button>
        </div>
      </div>
    </Card>
  );
}
