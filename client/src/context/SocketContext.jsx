import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useApp } from './AppContext.jsx';
import { useGeo } from './GeoContext.jsx';

const SocketContext = createContext({ socket: null, connected: false });

export function SocketProvider({ children }) {
  const { role, authUser, activeIncident } = useApp();
  const { coords, accuracy } = useGeo();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join:role', {
        role,
        userId: authUser?._id || 'demo-citizen',
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (socketRef.current && connected) {
      socketRef.current.emit('join:role', {
        role,
        userId: authUser?._id || 'demo-citizen',
      });
    }
  }, [role, authUser, connected]);

  // Continuously stream citizen's live GPS while an SOS is active
  const isTrackingActive =
    role === 'citizen' &&
    activeIncident &&
    !String(activeIncident._id || '').startsWith('offline-') &&
    ['active', 'dispatched', 'en_route', 'arrived'].includes(activeIncident.status);

  useEffect(() => {
    if (!isTrackingActive || !socketRef.current || !connected) return;
    const emitLoc = () => {
      socketRef.current.emit('citizen:location_update', {
        incidentId: activeIncident._id,
        lat: coords.lat,
        lng: coords.lng,
        accuracy,
      });
    };
    emitLoc();
    const timer = setInterval(emitLoc, 5000);
    return () => clearInterval(timer);
  }, [isTrackingActive, activeIncident?._id, coords.lat, coords.lng, accuracy, connected]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
