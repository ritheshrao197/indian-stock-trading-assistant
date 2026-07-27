import { useEffect, useState, useCallback } from 'react';
import useWebSocket from 'react-use-websocket';

interface WebSocketMessage {
  type: 'price' | 'trade' | 'indicator' | 'alert';
  symbol: string;
  data: any;
  timestamp: string;
}

export function useWebSocketData(symbol: string) {
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<WebSocketMessage[]>([]);

  const wsUrl = typeof window !== 'undefined'
    ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.hostname}:8000/ws/${symbol}`
    : `ws://127.0.0.1:8000/ws/${symbol}`;

  const { sendMessage, lastMessage, readyState } = useWebSocket(
    symbol ? wsUrl : null,
    {
      onOpen: () => {
        console.log(`WebSocket connected for ${symbol}`);
        setIsConnected(true);
      },
      onClose: () => {
        console.log(`WebSocket disconnected for ${symbol}`);
        setIsConnected(false);
      },
      onError: (error) => {
        console.warn('WebSocket error, waiting for reconnect:', error);
      },
      shouldReconnect: (closeEvent) => true,
      reconnectInterval: 3000,
      reconnectAttempts: 10,
    }
  );

  useEffect(() => {
    if (lastMessage) {
      try {
        const message: WebSocketMessage = JSON.parse(lastMessage.data);
        if (message.type === 'price') {
          setLastPrice(message.data.price);
        }
        setMessages(prev => [...prev.slice(-50), message]); // Keep last 50 messages
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  const sendAlert = useCallback((price: number, type: 'above' | 'below') => {
    if (readyState === 1) {
      sendMessage(JSON.stringify({
        type: 'alert',
        symbol,
        data: { price, type },
        timestamp: new Date().toISOString(),
      }));
    }
  }, [sendMessage, symbol, readyState]);

  return {
    isConnected,
    lastPrice,
    messages,
    sendAlert,
  };
}
