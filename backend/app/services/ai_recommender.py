import numpy as np
from typing import Dict, Tuple, List, Optional
from datetime import datetime
import pandas as pd
from loguru import logger
import json

class AIRecommender:
    def __init__(self, analysis_data: Dict):
        self.data = analysis_data
        self.confidence_weights = {
            "technical": 0.30,
            "fundamental": 0.20,
            "volume": 0.15,
            "options": 0.10,
            "sentiment": 0.15,
            "market_context": 0.10
        }
        self.scores = {}
    
    def generate_recommendation(self) -> Dict:
        """Generate comprehensive recommendation"""
        try:
            # Calculate all scores
            technical_score = self._analyze_technical()
            fundamental_score = self._analyze_fundamental()
            volume_score = self._analyze_volume()
            options_score = self._analyze_options()
            sentiment_score = self._analyze_sentiment()
            market_score = self._analyze_market_context()
            
            self.scores = {
                "technical": technical_score,
                "fundamental": fundamental_score,
                "volume": volume_score,
                "options": options_score,
                "sentiment": sentiment_score,
                "market_context": market_score
            }
            
            # Calculate overall score
            overall_score = (
                technical_score * self.confidence_weights["technical"] +
                fundamental_score * self.confidence_weights["fundamental"] +
                volume_score * self.confidence_weights["volume"] +
                options_score * self.confidence_weights["options"] +
                sentiment_score * self.confidence_weights["sentiment"] +
                market_score * self.confidence_weights["market_context"]
            )
            
            # Determine recommendation
            recommendation = self._get_recommendation(overall_score)
            confidence = min(95, max(50, overall_score))
            
            # Determine best strategy
            best_strategy = self._determine_strategy(technical_score, fundamental_score)
            
            # Calculate targets and stop loss
            current_price = self.data.get('current_price', 0)
            atr = self.data.get('technical_indicators', {}).get('atr', current_price * 0.02)
            
            targets = self._calculate_targets(current_price, overall_score, atr)
            stop_loss = self._calculate_stop_loss(current_price, overall_score, atr)
            
            # Generate explanation
            explanation = self._generate_explanation(recommendation, overall_score)
            
            return {
                "recommendation": recommendation,
                "confidence_score": confidence,
                "confidence_breakdown": self.scores,
                "best_strategy": best_strategy,
                "entry_price": current_price,
                "stop_loss": stop_loss,
                "targets": targets,
                "risk_reward_ratio": self._calculate_rrr(current_price, stop_loss, targets["target_1"]),
                "position_size": self._calculate_position_size(current_price, stop_loss),
                "risk_level": self._determine_risk_level(current_price, atr),
                "volatility_score": min(100, (atr / current_price) * 1000 if current_price > 0 else 0),
                "max_drawdown_estimate": atr * 2,
                "explanation": explanation,
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generating recommendation: {e}")
            return {}
    
    def _analyze_technical(self) -> float:
        """Score technical indicators from 0 (bearish) to 100 (bullish)"""
        score = 50  # Start neutral
        
        try:
            tech = self.data.get('technical_indicators', {})
            current_price = self.data.get('current_price', 0)
            
            # EMA Analysis
            ema_data = tech.get('ema', {})
            if ema_data:
                # Check price vs EMAs
                if current_price > ema_data.get('ema_200', 0):
                    score += 10
                else:
                    score -= 10
                if current_price > ema_data.get('ema_50', 0):
                    score += 5
                else:
                    score -= 5
                if current_price > ema_data.get('ema_20', 0):
                    score += 5
                else:
                    score -= 5
                if current_price > ema_data.get('ema_9', 0):
                    score += 5
                else:
                    score -= 5
                    
                # Check EMA alignment
                if (ema_data.get('ema_9', 0) > ema_data.get('ema_20', 0) > 
                    ema_data.get('ema_50', 0) > ema_data.get('ema_200', 0)):
                    score += 10
                elif (ema_data.get('ema_9', 0) < ema_data.get('ema_20', 0) < 
                      ema_data.get('ema_50', 0) < ema_data.get('ema_200', 0)):
                    score -= 10
            
            # RSI Analysis
            rsi_val = tech.get('rsi', 50)
            if rsi_val > 70:
                score -= 5  # Overbought pullback risk
            elif rsi_val > 60:
                score += 10  # Strong bullish momentum
            elif rsi_val < 30:
                score += 5  # Oversold bounce potential
            elif rsi_val < 40:
                score -= 10  # Bearish momentum
            
            # MACD
            macd_data = tech.get('macd', {})
            if macd_data:
                if macd_data.get('trend') == "Bullish":
                    score += 10
                else:
                    score -= 10
            
            # ADX
            adx_val = tech.get('adx', 25)
            # BB Position
            bb_data = tech.get('bollinger_bands', {})
            if bb_data:
                position = bb_data.get('position', 'Inside')
                if position == "Above Upper Band":
                    if adx_val > 25:
                        score += 5  # Momentum breakout
                    else:
                        score -= 5  # Mean reversion sell
                elif position == "Below Lower Band":
                    if adx_val > 25:
                        score -= 5  # Breakdown trend continuation
                    else:
                        score += 5  # Mean reversion buy
            
            # Supertrend
            supertrend_data = tech.get('supertrend', {})
            if supertrend_data:
                if supertrend_data.get('signal') == "Buy":
                    score += 10
                elif supertrend_data.get('signal') == "Sell":
                    score -= 10
            
            # Ichimoku
            ichimoku_data = tech.get('ichimoku', {})
            if ichimoku_data:
                pos = ichimoku_data.get('cloud_position', '')
                if "Bullish" in pos:
                    score += 10
                elif "Bearish" in pos:
                    score -= 10
                    
            # Pivot points
            pivots_data = tech.get('pivots', {})
            if pivots_data:
                pos = pivots_data.get('position', '')
                if "Bullish" in pos:
                    score += 5
                elif "Bearish" in pos:
                    score -= 5
                    
        except Exception as e:
            logger.error(f"Error in _analyze_technical: {e}")
            
        return float(min(100, max(0, score)))
        
    def _analyze_fundamental(self) -> float:
        """Score fundamental indicators from 0 to 100"""
        score = 50  # Start neutral
        try:
            fun = self.data.get('fundamental_data', {})
            if not fun:
                return 50.0
            
            # PE Ratio
            pe = fun.get('pe_ratio', 0)
            if 0 < pe <= 25:
                score += 10
            elif pe > 40:
                score -= 10
                
            # Return on Equity (ROE)
            roe = fun.get('roe', 0)
            if roe >= 20:
                score += 15
            elif roe >= 12:
                score += 5
            elif roe < 8:
                score -= 10
                
            # Return on Assets/ROCE (approx)
            roce = fun.get('roce', 0)
            if roce >= 15:
                score += 10
            elif roce < 8:
                score -= 5
                
            # Debt to Equity
            d_e = fun.get('debt_to_equity', 0)
            if d_e < 0.5:
                score += 15
            elif d_e <= 1.5:
                score += 5
            elif d_e > 2.0:
                score -= 15
                
            # Institutional and promoter holdings
            promoter = fun.get('promoter_holding', 0)
            if promoter > 50:
                score += 5
            elif promoter < 30:
                score -= 5
                
            fii = fun.get('fii_holding', 0)
            if fii > 15:
                score += 5
                
        except Exception as e:
            logger.error(f"Error in _analyze_fundamental: {e}")
            
        return float(min(100, max(0, score)))

    def _analyze_volume(self) -> float:
        """Score volume characteristics from 0 to 100"""
        score = 50
        try:
            vol = self.data.get('volume_analysis', {})
            if not vol:
                return 50.0
            
            # Relative Volume / Volume Spike
            rel_vol = vol.get('relative_volume', 1.0)
            if rel_vol > 2.0:
                score += 15
            elif rel_vol > 1.5:
                score += 10
            elif rel_vol < 0.6:
                score -= 5
                
            # OBV Trend
            obv_trend = vol.get('obv_trend', 'Neutral')
            if obv_trend == "Bullish":
                score += 15
            elif obv_trend == "Bearish":
                score -= 15
                
            # MFI
            mfi = vol.get('money_flow_index', 50)
            if 50 < mfi <= 85:
                score += 10
            elif mfi > 85:
                score -= 5  # Overextended money flow
            elif mfi < 20:
                score += 5  # Deep oversold bounce possible
            elif mfi < 40:
                score -= 10
                
            # Price Volume Correlation
            vol_profile = vol.get('volume_analysis', {})
            corr = vol_profile.get('price_volume_correlation', 0.0)
            if corr > 0.3:
                score += 10
            elif corr < -0.3:
                score -= 10
                
        except Exception as e:
            logger.error(f"Error in _analyze_volume: {e}")
            
        return float(min(100, max(0, score)))

    def _analyze_options(self) -> float:
        """Score option chain dynamics from 0 to 100"""
        score = 50
        try:
            opt = self.data.get('options_analysis', {})
            if not opt:
                return 50.0
                
            # Put Call Ratio (PCR)
            pcr = opt.get('put_call_ratio', 1.0)
            if pcr < 0.7:
                score += 15  # Oversold / Bullish reversal
            elif 0.7 <= pcr <= 1.0:
                score += 10  # Bullish sentiment
            elif pcr > 1.3:
                score -= 15  # Overbought / Bearish reversal
            elif 1.0 < pcr <= 1.3:
                score -= 5   # Mildly bearish
                
            # Expiry Direction
            direction = opt.get('expiry_direction', 'Neutral')
            if direction == "Bullish":
                score += 15
            elif direction == "Bearish":
                score -= 15
                
        except Exception as e:
            logger.error(f"Error in _analyze_options: {e}")
            
        return float(min(100, max(0, score)))

    def _analyze_sentiment(self) -> float:
        """Score news and social sentiment from 0 to 100"""
        score = 50
        try:
            sent = self.data.get('sentiment_analysis', {})
            score_val = sent.get('score', 50)  # Assume 0-100 scale
            if isinstance(score_val, (int, float)):
                if 0 <= score_val <= 100:
                    score = score_val
                elif -1 <= score_val <= 1:
                    score = (score_val + 1) * 50
        except Exception as e:
            logger.error(f"Error in _analyze_sentiment: {e}")
        return float(score)

    def _analyze_market_context(self) -> float:
        """Score broader market context from 0 to 100"""
        score = 50
        try:
            context = self.data.get('market_context', {})
            nifty_trend = context.get('nifty_trend', 'Neutral')
            if nifty_trend == "Bullish":
                score += 15
            elif nifty_trend == "Bearish":
                score -= 15
                
            sector_trend = context.get('sector_trend', 'Neutral')
            if sector_trend == "Bullish":
                score += 15
            elif sector_trend == "Bearish":
                score -= 15
        except Exception as e:
            logger.error(f"Error in _analyze_market_context: {e}")
        return float(min(100, max(0, score)))

    def _get_recommendation(self, overall_score: float) -> str:
        if overall_score >= 75:
            return "Strong Buy"
        elif overall_score >= 60:
            return "Buy"
        elif overall_score >= 40:
            return "Hold"
        elif overall_score >= 25:
            return "Sell"
        else:
            return "Strong Sell"

    def _determine_strategy(self, tech_score: float, fund_score: float) -> str:
        if fund_score >= 65 and tech_score >= 65:
            return "Growth & Momentum Buy (Long Term)"
        elif fund_score >= 65 and tech_score < 45:
            return "Value Buy / Capital Accumulation"
        elif fund_score < 45 and tech_score >= 65:
            return "Short-Term Swing / Momentum Trade"
        elif fund_score < 45 and tech_score < 45:
            return "Avoid / Exit / Short Position"
        else:
            return "Neutral / Range Bound Consolidation Strategy"

    def _calculate_targets(self, current_price: float, overall_score: float, atr: float) -> Dict:
        if overall_score >= 50:
            return {
                "target_1": round(current_price + (1.5 * atr), 2),
                "target_2": round(current_price + (3.0 * atr), 2),
                "target_3": round(current_price + (5.0 * atr), 2)
            }
        else:
            return {
                "target_1": round(current_price - (1.5 * atr), 2),
                "target_2": round(current_price - (3.0 * atr), 2),
                "target_3": round(current_price - (5.0 * atr), 2)
            }

    def _calculate_stop_loss(self, current_price: float, overall_score: float, atr: float) -> float:
        if overall_score >= 50:
            return round(current_price - (1.5 * atr), 2)
        else:
            return round(current_price + (1.5 * atr), 2)

    def _calculate_rrr(self, current_price: float, stop_loss: float, target: float) -> float:
        risk = abs(current_price - stop_loss)
        reward = abs(target - current_price)
        if risk == 0:
            return 0.0
        return round(reward / risk, 2)

    def _calculate_position_size(self, current_price: float, stop_loss: float) -> float:
        try:
            risk_per_share = abs(current_price - stop_loss)
            if risk_per_share == 0:
                return 0.0
            # Risk 1% of a 100,000 INR portfolio = 1,000 INR risk
            portfolio = 100000.0
            risk_amount = 1000.0
            shares = risk_amount / risk_per_share
            allocation_pct = (shares * current_price) / portfolio * 100
            return float(round(min(20.0, allocation_pct), 2))
        except:
            return 0.0

    def _determine_risk_level(self, current_price: float, atr: float) -> str:
        if current_price == 0:
            return "Medium"
        ratio = atr / current_price
        if ratio < 0.015:
            return "Low"
        elif ratio < 0.03:
            return "Medium"
        else:
            return "High"

    def _generate_explanation(self, recommendation: str, overall_score: float) -> str:
        tech_score = self.scores.get("technical", 50)
        fund_score = self.scores.get("fundamental", 50)
        vol_score = self.scores.get("volume", 50)
        
        explanation = f"AI Recommender generates a '{recommendation}' rating with an overall confidence score of {overall_score:.1f}/100. "
        
        reasons = []
        if tech_score >= 60:
            reasons.append("strong bullish momentum indicated by moving averages and trend indicators")
        elif tech_score < 40:
            reasons.append("bearish technical setup suggesting further downside or correction")
            
        if fund_score >= 60:
            reasons.append("healthy balance sheet metrics, return ratios, and efficient debt structure")
        elif fund_score < 40:
            reasons.append("elevated valuations or weaker fundamental return profiles")
            
        if vol_score >= 60:
            reasons.append("strong volume support with signs of institutional accumulation")
        elif vol_score < 40:
            reasons.append("declining volume or selling pressure during drawdowns")
            
        if reasons:
            explanation += "This is driven by " + ", ".join(reasons) + "."
        else:
            explanation += "The stock exhibits neutral setups across technical and fundamental layers, suggesting consolidation."
            
        return explanation
