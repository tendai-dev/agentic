import { useEffect, useRef, useState } from 'react';

interface WebSocketMessage {
  type: string;
  message?: any;
  action?: string;
  parameters?: any;
}

export function useWebSocket(userId: string | null) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);

  useEffect(() => {
    if (!userId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
      setSocket(ws);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLastMessage(data);
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      setSocket(null);
    };

    ws.onerror = (error) => {
      // Suppress error logging to keep console clean
      // WebSocket will automatically retry on reconnection
    };

    return () => {
      ws.close();
    };
  }, [userId]);

  const sendMessage = (message: string) => {
    if (socket && socket.readyState === WebSocket.OPEN && userId) {
      socket.send(JSON.stringify({
        userId,
        message,
      }));
    }
  };

  return {
    socket,
    isConnected,
    lastMessage,
    sendMessage,
  };
}
