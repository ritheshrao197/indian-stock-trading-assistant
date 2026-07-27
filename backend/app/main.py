from fastapi import FastAPI
from app.services.stock_analyzer import StockAnalyzer
from app.services.ai_recommender import AIRecommender
import uvicorn

app = FastAPI(title="AI Trading Assistant API", version="1.0.0")

@app.get("/")
def read_root():
    return {"status": "running", "service": "AI Trading Assistant API"}

@app.get("/api/v1/analyze/{symbol}")
async def analyze_stock(symbol: str, exchange: str = "NSE"):
    analyzer = StockAnalyzer(symbol, exchange=exchange)
    success = await analyzer.fetch_data()
    if not success:
        return {"error": f"Failed to fetch data for symbol {symbol}"}
    
    analysis = analyzer.generate_complete_analysis()
    recommender = AIRecommender(analysis)
    recommendation = recommender.generate_recommendation()
    
    return {
        "symbol": symbol,
        "analysis": analysis,
        "recommendation": recommendation
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
