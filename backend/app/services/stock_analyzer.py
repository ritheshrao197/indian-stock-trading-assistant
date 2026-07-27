import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional, Any
from datetime import datetime, timedelta
import talib
import yfinance as yf
from loguru import logger
import asyncio

class StockAnalyzer:
    def __init__(self, symbol: str, exchange: str = "NSE"):
        self.symbol = symbol.upper()
        self.exchange = exchange
        self.suffix = ".NS" if exchange == "NSE" else ".BO"
        self.data = None
        self.intraday_data = None
        self.technical_indicators = {}
        self.fundamental_data = {}
        self.price_action = {}
        self.cached_analysis = None
        
    async def fetch_data(self, period: str = "1y", interval: str = "1d") -> bool:
        """Fetch stock data from Yahoo Finance with async support"""
        try:
            ticker = yf.Ticker(self.symbol + self.suffix)
            
            # Fetch historical data (blocking call, run in thread pool if needed, but simple loop is fine for now)
            loop = asyncio.get_event_loop()
            self.data = await loop.run_in_executor(None, lambda: ticker.history(period=period, interval=interval))
            
            if self.data is None or self.data.empty:
                logger.error(f"No data found for {self.symbol}")
                return False
                
            # Fetch fundamental data
            self.fundamental_data = await self._fetch_fundamentals_async(ticker)
            
            # Fetch intraday data if available
            await self._fetch_intraday()
            
            return True
        except Exception as e:
            logger.error(f"Error fetching data for {self.symbol}: {e}")
            return False
    
    async def _fetch_fundamentals_async(self, ticker) -> Dict:
        """Fetch fundamental data asynchronously"""
        try:
            loop = asyncio.get_event_loop()
            info = await loop.run_in_executor(None, lambda: ticker.info)
            
            pe_ratio = info.get('trailingPE', 0)
            if pe_ratio == 0:
                pe_ratio = info.get('forwardPE', 0)
                
            return {
                "market_cap": info.get('marketCap', 0),
                "pe_ratio": pe_ratio,
                "eps": info.get('trailingEps', 0),
                "book_value": info.get('bookValue', 0),
                "dividend_yield": info.get('dividendYield', 0) * 100 if info.get('dividendYield') else 0,
                "roe": info.get('returnOnEquity', 0) * 100 if info.get('returnOnEquity') else 0,
                "roce": info.get('returnOnAssets', 0) * 100 if info.get('returnOnAssets') else 0,
                "debt_to_equity": info.get('debtToEquity', 0),
                "sector": info.get('sector', ''),
                "industry": info.get('industry', ''),
                "promoter_holding": info.get('heldPercentInsiders', 0) * 100 if info.get('heldPercentInsiders') else 0,
                "fii_holding": info.get('heldPercentInstitutions', 0) * 100 if info.get('heldPercentInstitutions') else 0,
                "dii_holding": 0,  # Would need separate API
                "public_holding": 0,  # Would need separate API
                "beta": info.get('beta', 0),
                "52_week_high": info.get('fiftyTwoWeekHigh', 0),
                "52_week_low": info.get('fiftyTwoWeekLow', 0),
                "volume": info.get('volume', 0),
                "avg_volume": info.get('averageVolume', 0),
                "short_ratio": info.get('shortRatio', 0),
            }
        except Exception as e:
            logger.error(f"Error fetching fundamentals for {self.symbol}: {e}")
            return {}
    
    async def _fetch_intraday(self):
        """Fetch intraday data"""
        try:
            ticker = yf.Ticker(self.symbol + self.suffix)
            loop = asyncio.get_event_loop()
            self.intraday_data = await loop.run_in_executor(None, lambda: ticker.history(period="5d", interval="5m"))
        except Exception as e:
            logger.warning(f"Could not fetch intraday data for {self.symbol}: {e}")
            self.intraday_data = None
    
    def calculate_all_indicators(self) -> Dict:
        """Calculate all technical indicators"""
        if self.data is None or self.data.empty:
            return {}
        
        df = self.data.copy()
        close = df['Close']
        high = df['High']
        low = df['Low']
        volume = df['Volume']
        
        # Moving Averages
        ema_9 = talib.EMA(close, timeperiod=9)
        ema_20 = talib.EMA(close, timeperiod=20)
        ema_50 = talib.EMA(close, timeperiod=50)
        ema_100 = talib.EMA(close, timeperiod=100)
        ema_200 = talib.EMA(close, timeperiod=200)
        
        # RSI
        rsi_14 = talib.RSI(close, timeperiod=14)
        
        # MACD
        macd_line, macd_signal, macd_hist = talib.MACD(close, fastperiod=12, slowperiod=26, signalperiod=9)
        
        # Bollinger Bands
        bb_upper, bb_middle, bb_lower = talib.BBANDS(close, timeperiod=20, nbdevup=2, nbdevdn=2)
        
        # ATR
        atr_14 = talib.ATR(high, low, close, timeperiod=14)
        
        # ADX
        adx_14 = talib.ADX(high, low, close, timeperiod=14)
        
        # Supertrend
        supertrend = self._calculate_supertrend(high, low, close)
        
        # Ichimoku Cloud
        ichimoku = self._calculate_ichimoku(high, low, close)
        
        # Fibonacci Levels
        fib_levels = self._calculate_fibonacci(high, low, close)
        
        # Pivot Points
        pivots = self._calculate_pivots(high, low, close)
        
        # Volume indicators
        obv = talib.OBV(close, volume)
        mfi = talib.MFI(high, low, close, volume, timeperiod=14)
        
        # Stochastic
        stoch_k, stoch_d = talib.STOCH(high, low, close, fastk_period=14, slowk_period=3, slowd_period=3)
        
        # Williams %R
        willr = talib.WILLR(high, low, close, timeperiod=14)
        
        # CCI
        cci = talib.CCI(high, low, close, timeperiod=20)
        
        # Ultimate Oscillator
        ult_osc = talib.ULTOSC(high, low, close, timeperiod1=7, timeperiod2=14, timeperiod3=28)
        
        # Average Directional Index
        plus_di = talib.PLUS_DI(high, low, close, timeperiod=14)
        minus_di = talib.MINUS_DI(high, low, close, timeperiod=14)
        
        self.technical_indicators = {
            "ema": {
                "ema_9": ema_9.iloc[-1] if not pd.isna(ema_9.iloc[-1]) else close.iloc[-1],
                "ema_20": ema_20.iloc[-1] if not pd.isna(ema_20.iloc[-1]) else close.iloc[-1],
                "ema_50": ema_50.iloc[-1] if not pd.isna(ema_50.iloc[-1]) else close.iloc[-1],
                "ema_100": ema_100.iloc[-1] if not pd.isna(ema_100.iloc[-1]) else close.iloc[-1],
                "ema_200": ema_200.iloc[-1] if not pd.isna(ema_200.iloc[-1]) else close.iloc[-1],
            },
            "rsi": rsi_14.iloc[-1] if not pd.isna(rsi_14.iloc[-1]) else 50,
            "macd": {
                "macd": macd_line.iloc[-1] if not pd.isna(macd_line.iloc[-1]) else 0,
                "signal": macd_signal.iloc[-1] if not pd.isna(macd_signal.iloc[-1]) else 0,
                "histogram": macd_hist.iloc[-1] if not pd.isna(macd_hist.iloc[-1]) else 0,
                "trend": "Bullish" if (not pd.isna(macd_line.iloc[-1]) and not pd.isna(macd_signal.iloc[-1]) and macd_line.iloc[-1] > macd_signal.iloc[-1]) else "Bearish"
            },
            "bollinger_bands": {
                "upper": bb_upper.iloc[-1] if not pd.isna(bb_upper.iloc[-1]) else close.iloc[-1] * 1.05,
                "middle": bb_middle.iloc[-1] if not pd.isna(bb_middle.iloc[-1]) else close.iloc[-1],
                "lower": bb_lower.iloc[-1] if not pd.isna(bb_lower.iloc[-1]) else close.iloc[-1] * 0.95,
                "position": self._get_bb_position(close.iloc[-1], bb_upper.iloc[-1], bb_middle.iloc[-1], bb_lower.iloc[-1])
            },
            "atr": atr_14.iloc[-1] if not pd.isna(atr_14.iloc[-1]) else close.iloc[-1] * 0.02,
            "adx": adx_14.iloc[-1] if not pd.isna(adx_14.iloc[-1]) else 25,
            "supertrend": supertrend,
            "ichimoku": ichimoku,
            "fibonacci": fib_levels,
            "pivots": pivots,
            "vwap": self._calculate_vwap(df),
            "volume_indicators": {
                "obv": obv.iloc[-1] if not pd.isna(obv.iloc[-1]) else 0,
                "mfi": mfi.iloc[-1] if not pd.isna(mfi.iloc[-1]) else 50,
            },
            "oscillators": {
                "stoch_k": stoch_k.iloc[-1] if not pd.isna(stoch_k.iloc[-1]) else 50,
                "stoch_d": stoch_d.iloc[-1] if not pd.isna(stoch_d.iloc[-1]) else 50,
                "willr": willr.iloc[-1] if not pd.isna(willr.iloc[-1]) else -50,
                "cci": cci.iloc[-1] if not pd.isna(cci.iloc[-1]) else 0,
                "ult_osc": ult_osc.iloc[-1] if not pd.isna(ult_osc.iloc[-1]) else 50,
            },
            "directional": {
                "plus_di": plus_di.iloc[-1] if not pd.isna(plus_di.iloc[-1]) else 20,
                "minus_di": minus_di.iloc[-1] if not pd.isna(minus_di.iloc[-1]) else 20,
            },
            "current_price": close.iloc[-1],
            "change_percent": ((close.iloc[-1] - close.iloc[-2]) / close.iloc[-2]) * 100 if len(close) > 1 else 0,
        }
        
        return self.technical_indicators
    
    def _get_bb_position(self, price, upper, middle, lower):
        """Get Bollinger Band position"""
        if price >= upper:
            return "Above Upper Band"
        elif price >= middle:
            return "Above Middle Band"
        elif price >= lower:
            return "Below Middle Band"
        else:
            return "Below Lower Band"
    
    def _calculate_supertrend(self, high, low, close, period=10, multiplier=3):
        """Calculate Supertrend indicator"""
        try:
            atr_val = talib.ATR(high, low, close, timeperiod=period)
            
            hl2 = (high + low) / 2
            upper_band = hl2 + (multiplier * atr_val)
            lower_band = hl2 - (multiplier * atr_val)
            
            # Determine Supertrend
            supertrend = pd.Series(index=close.index, dtype=float)
            trend = pd.Series(index=close.index, dtype=float)
            
            trend.iloc[0] = 1
            supertrend.iloc[0] = close.iloc[0]
            
            for i in range(1, len(close)):
                if close.iloc[i] > upper_band.iloc[i-1]:
                    trend.iloc[i] = 1
                    supertrend.iloc[i] = lower_band.iloc[i]
                elif close.iloc[i] < lower_band.iloc[i-1]:
                    trend.iloc[i] = -1
                    supertrend.iloc[i] = upper_band.iloc[i]
                else:
                    trend.iloc[i] = trend.iloc[i-1]
                    if trend.iloc[i] == 1:
                        supertrend.iloc[i] = min(lower_band.iloc[i], supertrend.iloc[i-1])
                    else:
                        supertrend.iloc[i] = max(upper_band.iloc[i], supertrend.iloc[i-1])
            
            last_trend = trend.iloc[-1]
            return {
                "signal": "Buy" if last_trend == 1 else "Sell",
                "value": supertrend.iloc[-1] if not pd.isna(supertrend.iloc[-1]) else close.iloc[-1]
            }
        except Exception as e:
            logger.error(f"Error calculating supertrend: {e}")
            return {"signal": "Neutral", "value": close.iloc[-1]}
    
    def _calculate_ichimoku(self, high, low, close):
        """Calculate Ichimoku Cloud components"""
        try:
            # Tenkan-sen (Conversion Line)
            tenkan_period = 9
            tenkan_high = high.rolling(window=tenkan_period).max()
            tenkan_low = low.rolling(window=tenkan_period).min()
            tenkan = (tenkan_high + tenkan_low) / 2
            
            # Kijun-sen (Base Line)
            kijun_period = 26
            kijun_high = high.rolling(window=kijun_period).max()
            kijun_low = low.rolling(window=kijun_period).min()
            kijun = (kijun_high + kijun_low) / 2
            
            # Senkou Span A (Leading Span A)
            senkou_a = ((tenkan + kijun) / 2).shift(kijun_period)
            
            # Senkou Span B (Leading Span B)
            senkou_b_period = 52
            senkou_b_high = high.rolling(window=senkou_b_period).max()
            senkou_b_low = low.rolling(window=senkou_b_period).min()
            senkou_b = ((senkou_b_high + senkou_b_low) / 2).shift(kijun_period)
            
            current_price = close.iloc[-1]
            
            # Determine cloud position
            if current_price > senkou_a.iloc[-1] and current_price > senkou_b.iloc[-1]:
                cloud_position = "Above Cloud (Bullish)"
            elif current_price < senkou_a.iloc[-1] and current_price < senkou_b.iloc[-1]:
                cloud_position = "Below Cloud (Bearish)"
            else:
                cloud_position = "Inside Cloud (Neutral)"
            
            return {
                "tenkan": tenkan.iloc[-1] if not pd.isna(tenkan.iloc[-1]) else close.iloc[-1],
                "kijun": kijun.iloc[-1] if not pd.isna(kijun.iloc[-1]) else close.iloc[-1],
                "senkou_a": senkou_a.iloc[-1] if not pd.isna(senkou_a.iloc[-1]) else close.iloc[-1],
                "senkou_b": senkou_b.iloc[-1] if not pd.isna(senkou_b.iloc[-1]) else close.iloc[-1],
                "cloud_position": cloud_position
            }
        except Exception as e:
            logger.error(f"Error calculating ichimoku: {e}")
            return {
                "tenkan": close.iloc[-1],
                "kijun": close.iloc[-1],
                "senkou_a": close.iloc[-1],
                "senkou_b": close.iloc[-1],
                "cloud_position": "Unknown"
            }
    
    def _calculate_fibonacci(self, high, low, close):
        """Calculate Fibonacci retracement levels"""
        try:
            recent_high = high[-50:].max()
            recent_low = low[-50:].min()
            diff = recent_high - recent_low
            
            return {
                "level_0": recent_high,
                "level_236": recent_high - (diff * 0.236),
                "level_382": recent_high - (diff * 0.382),
                "level_50": recent_high - (diff * 0.5),
                "level_618": recent_high - (diff * 0.618),
                "level_786": recent_high - (diff * 0.786),
                "level_100": recent_low,
                "current_position": ((close.iloc[-1] - recent_low) / diff * 100) if diff > 0 else 0
            }
        except Exception as e:
            logger.error(f"Error calculating fibonacci: {e}")
            return {}
    
    def _calculate_pivots(self, high, low, close):
        """Calculate pivot points"""
        try:
            yesterday_high = high.iloc[-2] if len(high) > 1 else high.iloc[-1]
            yesterday_low = low.iloc[-2] if len(low) > 1 else low.iloc[-1]
            yesterday_close = close.iloc[-2] if len(close) > 1 else close.iloc[-1]
            
            pivot = (yesterday_high + yesterday_low + yesterday_close) / 3
            r1 = (2 * pivot) - yesterday_low
            r2 = pivot + (yesterday_high - yesterday_low)
            r3 = r1 + (yesterday_high - yesterday_low)
            s1 = (2 * pivot) - yesterday_high
            s2 = pivot - (yesterday_high - yesterday_low)
            s3 = s1 - (yesterday_high - yesterday_low)
            
            current_price = close.iloc[-1]
            
            # Determine pivot position
            if current_price > r1:
                pivot_position = "Above R1 (Strong Bullish)"
            elif current_price > pivot:
                pivot_position = "Above Pivot (Bullish)"
            elif current_price > s1:
                pivot_position = "Above S1 (Neutral)"
            elif current_price > s2:
                pivot_position = "Below S1 (Bearish)"
            else:
                pivot_position = "Below S2 (Strong Bearish)"
            
            return {
                "pivot": pivot,
                "r1": r1,
                "r2": r2,
                "r3": r3,
                "s1": s1,
                "s2": s2,
                "s3": s3,
                "position": pivot_position
            }
        except Exception as e:
            logger.error(f"Error calculating pivots: {e}")
            return {}
    
    def _calculate_vwap(self, df):
        """Calculate VWAP"""
        try:
            typical_price = (df['High'] + df['Low'] + df['Close']) / 3
            vwap = (typical_price * df['Volume']).cumsum() / df['Volume'].cumsum()
            return vwap.iloc[-1] if not pd.isna(vwap.iloc[-1]) else df['Close'].iloc[-1]
        except Exception as e:
            logger.error(f"Error calculating VWAP: {e}")
            return df['Close'].iloc[-1]
    
    def detect_patterns(self) -> Dict:
        """Detect all price patterns"""
        patterns = []
        
        if self.data is None or self.data.empty:
            return {"candlestick_patterns": patterns, "support_resistance": {"supports": [], "resistances": []}}
        
        try:
            close = self.data['Close']
            high = self.data['High']
            low = self.data['Low']
            open_price = self.data['Open']
            
            # Candlestick patterns
            pattern_functions = {
                "Hammer": talib.CDLHAMMER,
                "Hanging Man": talib.CDLHANGINGMAN,
                "Bullish Engulfing": talib.CDLENGULFING,
                "Bearish Engulfing": talib.CDLENGULFING,
                "Doji": talib.CDLDOJI,
                "Dragonfly Doji": talib.CDLDRAGONFLYDOJI,
                "Gravestone Doji": talib.CDLGRAVESTONEDOJI,
                "Morning Star": talib.CDLMORNINGSTAR,
                "Evening Star": talib.CDLEVENINGSTAR,
                "Three White Soldiers": talib.CDL3WHITESOLDIERS,
                "Three Black Crows": talib.CDL3BLACKCROWS,
                "Shooting Star": talib.CDLSHOOTINGSTAR,
                "Marubozu": talib.CDLMARUBOZU,
                "Harami": talib.CDLHARAMI,
                "Harami Cross": talib.CDLHARAMICROSS,
                "Piercing Line": talib.CDLPIERCING,
                "Dark Cloud Cover": talib.CDLDARKCLOUDCOVER,
                "Bullish Doji Star": talib.CDLDOJISTAR,
                "Bearish Doji Star": talib.CDLDOJISTAR,
                "Rising Three Methods": talib.CDLRISEFALL3METHODS,
                "Falling Three Methods": talib.CDLRISEFALL3METHODS,
            }
            
            for pattern_name, pattern_func in pattern_functions.items():
                try:
                    result = pattern_func(open_price, high, low, close)
                    if not result.empty and result.iloc[-1] != 0:
                        pattern_type = "Bullish" if result.iloc[-1] > 0 else "Bearish" if result.iloc[-1] < 0 else "Neutral"
                        patterns.append({
                            "name": pattern_name,
                            "type": pattern_type,
                            "reliability": self._get_pattern_reliability(pattern_name)
                        })
                except Exception as e:
                    logger.warning(f"Error detecting {pattern_name}: {e}")
            
            # Remove duplicates
            unique_patterns = []
            seen = set()
            for p in patterns:
                key = (p['name'], p['type'])
                if key not in seen:
                    seen.add(key)
                    unique_patterns.append(p)
            
            # Find support and resistance
            supports, resistances = self._find_support_resistance()
            
            # Detect chart patterns
            chart_patterns = self._detect_chart_patterns()
            
            return {
                "candlestick_patterns": unique_patterns,
                "support_resistance": {
                    "supports": supports,
                    "resistances": resistances
                },
                "chart_patterns": chart_patterns
            }
        except Exception as e:
            logger.error(f"Error detecting patterns: {e}")
            return {"candlestick_patterns": [], "support_resistance": {"supports": [], "resistances": []}}
    
    def _get_pattern_reliability(self, pattern_name: str) -> str:
        """Get reliability of candlestick pattern"""
        high_reliability = ["Bullish Engulfing", "Bearish Engulfing", "Morning Star", 
                           "Evening Star", "Three White Soldiers", "Three Black Crows"]
        medium_reliability = ["Hammer", "Hanging Man", "Shooting Star", "Piercing Line", 
                             "Dark Cloud Cover", "Harami"]
        low_reliability = ["Doji", "Dragonfly Doji", "Gravestone Doji", "Marubozu"]
        
        if pattern_name in high_reliability:
            return "High"
        elif pattern_name in medium_reliability:
            return "Medium"
        else:
            return "Low"
    
    def _find_support_resistance(self, window=20) -> Tuple[List[float], List[float]]:
        """Find support and resistance levels"""
        if self.data is None or len(self.data) < window * 2:
            return [], []
        
        try:
            high = self.data['High']
            low = self.data['Low']
            close = self.data['Close']
            
            # Find swing highs and lows
            swing_highs = []
            swing_lows = []
            
            for i in range(window, len(high) - window):
                if high.iloc[i] == high.iloc[i-window:i+window+1].max():
                    swing_highs.append(high.iloc[i])
                if low.iloc[i] == low.iloc[i-window:i+window+1].min():
                    swing_lows.append(low.iloc[i])
            
            # Cluster nearby levels
            supports = self._cluster_levels(swing_lows)
            resistances = self._cluster_levels(swing_highs)
            
            # Get recent levels
            current_price = close.iloc[-1]
            recent_supports = [s for s in supports if s < current_price][-3:] if supports else []
            recent_resistances = [r for r in resistances if r > current_price][:3] if resistances else []
            
            # Add previous day's close as support/resistance
            if len(close) > 1:
                prev_close = close.iloc[-2]
                if prev_close < current_price and prev_close not in recent_supports:
                    recent_supports.append(prev_close)
                elif prev_close > current_price and prev_close not in recent_resistances:
                    recent_resistances.append(prev_close)
            
            return sorted(recent_supports), sorted(recent_resistances)
        except Exception as e:
            logger.error(f"Error finding support/resistance: {e}")
            return [], []
    
    def _cluster_levels(self, levels, threshold=0.02):
        """Cluster similar price levels"""
        if not levels:
            return []
        
        levels = sorted(levels)
        clustered = []
        current_cluster = [levels[0]]
        
        for level in levels[1:]:
            if level <= current_cluster[-1] * (1 + threshold):
                current_cluster.append(level)
            else:
                clustered.append(np.mean(current_cluster))
                current_cluster = [level]
        
        if current_cluster:
            clustered.append(np.mean(current_cluster))
        
        return clustered
    
    def _detect_chart_patterns(self) -> List[Dict]:
        """Detect chart patterns"""
        patterns = []
        
        try:
            close = self.data['Close']
            
            if len(close) < 30:
                return patterns
            
            # Detect Double Top/Bottom
            if self._detect_double_top():
                patterns.append({"name": "Double Top", "type": "Bearish", "reliability": "High"})
            
            if self._detect_double_bottom():
                patterns.append({"name": "Double Bottom", "type": "Bullish", "reliability": "High"})
            
            # Detect Cup & Handle
            if self._detect_cup_handle():
                patterns.append({"name": "Cup & Handle", "type": "Bullish", "reliability": "Medium"})
            
            # Detect Triangle patterns
            triangle = self._detect_triangle()
            if triangle:
                patterns.append(triangle)
            
            # Detect Flags/Pennants
            flag = self._detect_flag()
            if flag:
                patterns.append(flag)
            
            # Detect Head & Shoulders
            if self._detect_head_shoulders():
                patterns.append({"name": "Head & Shoulders", "type": "Bearish", "reliability": "High"})
            
            if self._detect_inverse_head_shoulders():
                patterns.append({"name": "Inverse Head & Shoulders", "type": "Bullish", "reliability": "High"})
            
        except Exception as e:
            logger.error(f"Error detecting chart patterns: {e}")
        
        return patterns
    
    def _detect_double_top(self) -> bool:
        """Detect Double Top pattern"""
        try:
            close = self.data['Close']
            high = self.data['High']
            low = self.data['Low']
            
            if len(close) < 30:
                return False
            
            # Find peaks
            peaks = []
            for i in range(5, len(high) - 5):
                if high.iloc[i] == high.iloc[i-5:i+6].max():
                    peaks.append((i, high.iloc[i]))
            
            if len(peaks) < 2:
                return False
            
            # Check for two peaks at similar levels
            recent_peaks = peaks[-5:]
            for i in range(len(recent_peaks) - 1):
                for j in range(i + 1, len(recent_peaks)):
                    if abs(recent_peaks[i][1] - recent_peaks[j][1]) / recent_peaks[i][1] < 0.03:
                        # Check trough between peaks
                        trough_start = min(recent_peaks[i][0], recent_peaks[j][0])
                        trough_end = max(recent_peaks[i][0], recent_peaks[j][0])
                        trough = low.iloc[trough_start:trough_end].min()
                        
                        if trough < recent_peaks[i][1] * 0.95:
                            return True
            
            return False
        except:
            return False
    
    def _detect_double_bottom(self) -> bool:
        """Detect Double Bottom pattern"""
        try:
            close = self.data['Close']
            high = self.data['High']
            low = self.data['Low']
            
            if len(close) < 30:
                return False
            
            # Find valleys
            valleys = []
            for i in range(5, len(low) - 5):
                if low.iloc[i] == low.iloc[i-5:i+6].min():
                    valleys.append((i, low.iloc[i]))
            
            if len(valleys) < 2:
                return False
            
            # Check for two valleys at similar levels
            recent_valleys = valleys[-5:]
            for i in range(len(recent_valleys) - 1):
                for j in range(i + 1, len(recent_valleys)):
                    if abs(recent_valleys[i][1] - recent_valleys[j][1]) / recent_valleys[i][1] < 0.03:
                        # Check peak between valleys
                        peak_start = min(recent_valleys[i][0], recent_valleys[j][0])
                        peak_end = max(recent_valleys[i][0], recent_valleys[j][0])
                        peak = high.iloc[peak_start:peak_end].max()
                        
                        if peak > recent_valleys[i][1] * 1.05:
                            return True
            
            return False
        except:
            return False
    
    def _detect_cup_handle(self) -> bool:
        """Detect Cup & Handle pattern"""
        try:
            close = self.data['Close']
            
            if len(close) < 50:
                return False
            
            # Look for U-shaped pattern (cup)
            recent_data = close[-50:]
            min_idx = recent_data.values.argmin()
            
            if min_idx < 10 or min_idx > len(recent_data) - 10:
                return False
            
            left_high = recent_data.iloc[:min_idx].max()
            right_high = recent_data.iloc[min_idx:].max()
            
            # Check if cup is U-shaped (not V-shaped)
            cup_depth = (left_high - recent_data.iloc[min_idx]) / left_high
            
            if 0.1 < cup_depth < 0.3 and abs(left_high - right_high) / left_high < 0.05:
                # Check for handle (small pullback after cup)
                if len(close) > 55:
                    handle_data = close[-5:]
                    if handle_data.max() < right_high and handle_data.min() > recent_data.iloc[min_idx]:
                        return True
            
            return False
        except:
            return False
    
    def _detect_triangle(self) -> Optional[Dict]:
        """Detect triangle patterns"""
        try:
            high = self.data['High']
            low = self.data['Low']
            
            if len(high) < 30:
                return None
            
            recent_high = high[-20:]
            recent_low = low[-20:]
            
            # Check for converging trendlines
            high_slope = (recent_high.iloc[-1] - recent_high.iloc[0]) / len(recent_high)
            low_slope = (recent_low.iloc[-1] - recent_low.iloc[0]) / len(recent_low)
            
            # Symmetrical Triangle
            if abs(high_slope - low_slope) < 0.001:
                return {"name": "Symmetrical Triangle", "type": "Neutral", "reliability": "Medium"}
            
            # Ascending Triangle
            elif high_slope > 0 and abs(low_slope) < 0.001:
                return {"name": "Ascending Triangle", "type": "Bullish", "reliability": "Medium"}
            
            # Descending Triangle
            elif low_slope < 0 and abs(high_slope) < 0.001:
                return {"name": "Descending Triangle", "type": "Bearish", "reliability": "Medium"}
            
            return None
        except:
            return None
    
    def _detect_flag(self) -> Optional[Dict]:
        """Detect flag/pennant patterns"""
        try:
            close = self.data['Close']
            
            if len(close) < 20:
                return None
            
            # Look for sharp move followed by consolidation
            recent_data = close[-15:]
            
            # Check for flag pole (sharp move)
            if len(recent_data) > 5:
                first_5 = recent_data.iloc[:5]
                last_10 = recent_data.iloc[5:]
                
                first_range = first_5.max() - first_5.min()
                last_range = last_10.max() - last_10.min()
                
                # Flag pole should be larger than flag
                if first_range > last_range * 2:
                    return {"name": "Flag", "type": "Bullish", "reliability": "Medium"}
            
            return None
        except:
            return None
    
    def _detect_head_shoulders(self) -> bool:
        """Detect Head & Shoulders pattern"""
        try:
            close = self.data['Close']
            
            if len(close) < 30:
                return False
            
            # Find peaks
            peaks = []
            for i in range(2, len(close) - 2):
                if close.iloc[i] == close.iloc[i-2:i+3].max():
                    peaks.append((i, close.iloc[i]))
            
            if len(peaks) < 3:
                return False
            
            # Check for head and shoulders pattern
            for i in range(len(peaks) - 2):
                left_shoulder = peaks[i][1]
                head = peaks[i+1][1]
                right_shoulder = peaks[i+2][1]
                
                if head > left_shoulder and head > right_shoulder:
                    if abs(left_shoulder - right_shoulder) / left_shoulder < 0.1:
                        # Check neckline
                        neckline = min(close.iloc[peaks[i][0]:peaks[i+1][0]+1].min(),
                                     close.iloc[peaks[i+1][0]:peaks[i+2][0]+1].min())
                        
                        if close.iloc[-1] < neckline:
                            return True
            
            return False
        except:
            return False
    
    def _detect_inverse_head_shoulders(self) -> bool:
        """Detect Inverse Head & Shoulders pattern"""
        try:
            close = self.data['Close']
            
            if len(close) < 30:
                return False
            
            # Find valleys
            valleys = []
            for i in range(2, len(close) - 2):
                if close.iloc[i] == close.iloc[i-2:i+3].min():
                    valleys.append((i, close.iloc[i]))
            
            if len(valleys) < 3:
                return False
            
            # Check for inverse head and shoulders pattern
            for i in range(len(valleys) - 2):
                left_shoulder = valleys[i][1]
                head = valleys[i+1][1]
                right_shoulder = valleys[i+2][1]
                
                if head < left_shoulder and head < right_shoulder:
                    if abs(left_shoulder - right_shoulder) / left_shoulder < 0.1:
                        # Check neckline
                        neckline = max(close.iloc[valleys[i][0]:valleys[i+1][0]+1].max(),
                                     close.iloc[valleys[i+1][0]:valleys[i+2][0]+1].max())
                        
                        if close.iloc[-1] > neckline:
                            return True
            
            return False
        except:
            return False
    
    def calculate_volume_analysis(self) -> Dict:
        """Analyze volume patterns"""
        if self.data is None or self.data.empty:
            return {}
        
        try:
            volume = self.data['Volume']
            close = self.data['Close']
            high = self.data['High']
            low = self.data['Low']
            
            # Average volume
            avg_volume = volume.tail(20).mean()
            current_volume = volume.iloc[-1]
            
            # Volume spike
            volume_spike = current_volume / avg_volume if avg_volume > 0 else 1
            
            # Delivery percentage (approximation)
            if len(volume) > 5:
                delivery_pct = (current_volume / volume.tail(5).mean()) * 100
            else:
                delivery_pct = 50
            
            # Accumulation/Distribution
            ad_line = talib.AD(high, low, close, volume)
            
            # Money Flow Index
            mfi = talib.MFI(high, low, close, volume, timeperiod=14)
            
            # On Balance Volume trend
            obv = talib.OBV(close, volume)
            obv_trend = "Bullish" if obv.iloc[-1] > obv.iloc[-5] else "Bearish"
            
            # Volume trend
            volume_trend = "Increasing" if current_volume > volume.tail(5).mean() else "Decreasing"
            
            # Smart money signals
            smart_money = self._detect_smart_money_volume()
            
            return {
                "avg_volume": avg_volume,
                "current_volume": current_volume,
                "volume_spike": volume_spike,
                "delivery_percentage": delivery_pct,
                "accumulation_distribution": ad_line.iloc[-1] if not pd.isna(ad_line.iloc[-1]) else 0,
                "money_flow_index": mfi.iloc[-1] if not pd.isna(mfi.iloc[-1]) else 50,
                "obv_trend": obv_trend,
                "volume_trend": volume_trend,
                "relative_volume": current_volume / avg_volume if avg_volume > 0 else 0,
                "smart_money_signals": smart_money,
                "volume_analysis": self._analyze_volume_profile()
            }
        except Exception as e:
            logger.error(f"Error calculating volume analysis: {e}")
            return {}
    
    def _detect_smart_money_volume(self) -> List[str]:
        """Detect smart money signals from volume patterns"""
        signals = []
        
        try:
            volume = self.data['Volume']
            close = self.data['Close']
            high = self.data['High']
            low = self.data['Low']
            
            if len(volume) < 10:
                return signals
            
            current_volume = volume.iloc[-1]
            avg_volume = volume.tail(20).mean()
            
            # Volume spike with price increase - institutional buying
            if current_volume > avg_volume * 1.5 and close.iloc[-1] > close.iloc[-2]:
                signals.append("Strong Volume + Price Up → Institutional Buying")
            
            # Volume spike with price decrease - institutional selling
            elif current_volume > avg_volume * 1.5 and close.iloc[-1] < close.iloc[-2]:
                signals.append("Strong Volume + Price Down → Institutional Selling")
            
            # Low volume pullback - healthy consolidation
            elif current_volume < avg_volume * 0.7 and close.iloc[-1] < close.iloc[-2]:
                signals.append("Low Volume Pullback → Healthy Consolidation")
            
            # High volume breakout
            if current_volume > avg_volume * 2:
                if close.iloc[-1] > high.iloc[-2]:
                    signals.append("High Volume Breakout → Strong Move")
            
            # Accumulation phase
            volume_tail = volume.tail(5).mean()
            if volume_tail > avg_volume * 0.8:
                if close.iloc[-1] > close.iloc[-5]:
                    signals.append("Accumulation Phase → Potential Uptrend")
            
        except Exception as e:
            logger.error(f"Error detecting smart money signals: {e}")
        
        return signals
    
    def _analyze_volume_profile(self) -> Dict:
        """Analyze volume profile"""
        try:
            close = self.data['Close']
            volume = self.data['Volume']
            
            if len(close) < 10:
                return {"value_area": 0, "poc": 0}
            
            # Create volume profile (simplified)
            price_range = close.tail(50)
            vol = volume.tail(50)
            
            # Find Price-Volume Relationship
            price_vol_corr = price_range.corr(vol) if len(price_range) > 1 else 0
            
            return {
                "price_volume_correlation": price_vol_corr,
                "volume_weighted_price": (close * volume).sum() / volume.sum() if volume.sum() > 0 else close.iloc[-1],
                "volume_trend": "Accumulating" if price_vol_corr > 0.3 else "Distributing" if price_vol_corr < -0.3 else "Neutral"
            }
        except Exception as e:
            logger.error(f"Error analyzing volume profile: {e}")
            return {}
    
    def calculate_options_analysis(self) -> Dict:
        """Analyze options data (NSE) - Would integrate with NSE API"""
        # This would integrate with NSE option chain API
        # For now, return sample data with realistic calculations
        try:
            current_price = self.data['Close'].iloc[-1] if self.data is not None else 0
            
            # Simulate option chain data
            strikes = [current_price * (1 + i * 0.02) for i in range(-5, 6)]
            calls = [np.random.randint(1000, 5000) for _ in strikes]
            puts = [np.random.randint(1000, 5000) for _ in strikes]
            
            # Calculate max pain
            max_pain_strike = strikes[np.argmin([abs(c - p) for c, p in zip(calls, puts)])]
            
            # Calculate PCR
            pcr = sum(puts) / sum(calls) if sum(calls) > 0 else 1
            
            # Find highest OI
            max_call_oi = max(calls)
            max_put_oi = max(puts)
            
            return {
                "max_pain": max_pain_strike,
                "put_call_ratio": pcr,
                "highest_call_oi": max_call_oi,
                "highest_put_oi": max_put_oi,
                "support_zone": current_price * 0.97,
                "resistance_zone": current_price * 1.03,
                "expiry_direction": "Bullish" if pcr < 0.8 else "Bearish" if pcr > 1.2 else "Neutral",
                "option_chain": {
                    "strikes": strikes,
                    "calls": calls,
                    "puts": puts
                }
            }
        except Exception as e:
            logger.error(f"Error calculating options analysis: {e}")
            return {}

    def generate_complete_analysis(self) -> Dict:
        """Generate complete stock analysis"""
        try:
            # Calculate all indicators
            technical = self.calculate_all_indicators()
            patterns = self.detect_patterns()
            volume = self.calculate_volume_analysis()
            options = self.calculate_options_analysis()
            
            # Combine all data
            current_price = self.data['Close'].iloc[-1] if self.data is not None else 0
            
            return {
                "symbol": self.symbol,
                "exchange": self.exchange,
                "current_price": current_price,
                "change_percent": technical.get('change_percent', 0),
                "technical_indicators": technical,
                "patterns": patterns,
                "volume_analysis": volume,
                "options_analysis": options,
                "fundamental_data": self.fundamental_data,
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generating complete analysis: {e}")
            return {}
