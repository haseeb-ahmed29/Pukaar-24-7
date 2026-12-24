import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api.js';
import {
  clearOfflineQueue,
  enqueueHazard,
  enqueueIncident,
  loadOfflineQueue,
} from '../services/offlineQueue.js';
import { useApp } from './AppContext.jsx';

const OfflineContext = createContext(null);

export function OfflineProvider({ children }) {
  const { showToast } = useApp();
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [queue, setQueue] = useState(() => loadOfflineQueue());
  const [syncing, setSyncing] = useState(false);

  const isOnline = browserOnline && !simulatedOffline;
  const pendingCount = queue.incidents.length + queue.hazards.length;

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const syncNow = useCallback(async () => {
    const current = loadOfflineQueue();
    const total = current.incidents.length + current.hazards.length;
    if (total === 0 || !browserOnline || simulatedOffline || syncing) return null;

    setSyncing(true);
    try {
      const res = await apiFetch('/incidents/sync-batch', {
        method: 'POST',
        body: JSON.stringify(current),
      });
      const empty = clearOfflineQueue();
      setQueue(empty);
      showToast(
        `Synced ${res.counts?.incidents || 0} SOS & ${res.counts?.hazards || 0} hazard report(s).`,
        'success'
      );
      return res;
    } catch (err) {
      showToast(`Sync failed: ${err.message}`, 'warning');
      return null;
    } finally {
      setSyncing(false);
    }
  }, [browserOnline, simulatedOffline, syncing, showToast]);

  // Auto-sync when connectivity returns
  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      syncNow();
    }
  }, [isOnline, pendingCount, syncNow]);

  const queueIncidentLocally = useCallback((payload) => {
    const { queue: next, item } = enqueueIncident(payload);
    setQueue(next);
    return item;
  }, []);

  const queueHazardLocally = useCallback((payload) => {
    const { queue: next, item } = enqueueHazard(payload);
    setQueue(next);
    return item;
  }, []);

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        browserOnline,
        simulatedOffline,
        setSimulatedOffline,
        queue,
        pendingCount,
        syncing,
        syncNow,
        queueIncidentLocally,
        queueHazardLocally,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  return useContext(OfflineContext);
}
