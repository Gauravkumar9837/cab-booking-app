import { useEffect, useRef, useCallback } from 'react';
import { Client } from '@stomp/stompjs';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/api/ws/websocket';

export const useWebSocket = (onMessage) => {
  const clientRef = useRef(null);
  const token = localStorage.getItem('accessToken');

  const connect = useCallback(() => {
    const client = new Client({
      brokerURL: WS_URL.replace('http', 'ws'),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('WebSocket connected');

        client.subscribe('/user/queue/ride-update', (msg) => {
          const data = JSON.parse(msg.body);
          onMessage('ride-update', data);
        });

        client.subscribe('/user/queue/driver-location', (msg) => {
          const data = JSON.parse(msg.body);
          onMessage('driver-location', data);
        });

        client.subscribe('/user/queue/ride-request', (msg) => {
          const data = JSON.parse(msg.body);
          onMessage('ride-request', data);
        });

        client.subscribe('/topic/sos-alerts', (msg) => {
          const data = JSON.parse(msg.body);
          onMessage('sos-alert', data);
        });
      },
      onDisconnect: () => console.log('WebSocket disconnected'),
      onStompError: (err) => console.error('STOMP error:', err),
    });

    client.activate();
    clientRef.current = client;
  }, [token, onMessage]);

  const sendDriverLocation = useCallback((lat, lng) => {
    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: '/app/driver/location',
        body: JSON.stringify({ latitude: lat, longitude: lng, timestamp: Date.now() }),
      });
    }
  }, []);

  useEffect(() => {
    if (token) connect();
    return () => clientRef.current?.deactivate();
  }, [connect, token]);

  return { sendDriverLocation };
};