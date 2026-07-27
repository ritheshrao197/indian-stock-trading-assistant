from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from app.services.stock_analyzer import StockAnalyzer
from app.services.ai_recommender import AIRecommender
import uvicorn
import asyncio
import random
import pandas as pd

app = FastAPI(title="AI Trading Assistant API", version="1.0.0")

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

manager = ConnectionManager()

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

@app.get("/api/stock/historical/{symbol}")
async def get_historical_data(symbol: str, interval: str = "1D"):
    analyzer = StockAnalyzer(symbol, exchange="NSE")
    success = await analyzer.fetch_data()
    if not success or analyzer.data is None or analyzer.data.empty:
        return {"error": f"Failed to fetch data for symbol {symbol}"}
    
    chart_data = []
    df = analyzer.data
    for index, row in df.iterrows():
        date_str = index.strftime("%Y-%m-%d")
        chart_data.append({
            "date": date_str,
            "open": float(row["Open"]),
            "high": float(row["High"]),
            "low": float(row["Low"]),
            "close": float(row["Close"]),
            "volume": int(row["Volume"]),
        })
    
    return {"data": chart_data}

@app.websocket("/ws/{symbol}")
async def websocket_endpoint(websocket: WebSocket, symbol: str):
    await manager.connect(websocket)
    try:
        analyzer = StockAnalyzer(symbol, exchange="NSE")
        await analyzer.fetch_data()
        
        base_price = 100.0
        if analyzer.data is not None and not analyzer.data.empty:
            base_price = float(analyzer.data["Close"].iloc[-1])
            
        current_price = base_price
        
        while True:
            tick_change = random.uniform(-0.15, 0.15) * (base_price * 0.001)
            current_price += tick_change
            
            await websocket.send_json({
                "type": "price",
                "symbol": symbol,
                "data": {
                    "price": round(current_price, 2),
                    "time": pd.Timestamp.now().isoformat()
                },
                "timestamp": pd.Timestamp.now().isoformat()
            })
            await asyncio.sleep(1.0)
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WS error: {e}")
        manager.disconnect(websocket)

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
