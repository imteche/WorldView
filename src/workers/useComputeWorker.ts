// Hook for managing the compute WebWorker from React components

import { useEffect, useRef, useCallback } from 'react';

type WorkerCallback = (data: any) => void;

export function useComputeWorker() {
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef<Map<string, WorkerCallback>>(new Map());

  useEffect(() => {
    try {
      workerRef.current = new Worker(
        new URL('./computeWorker.ts', import.meta.url),
        { type: 'module' }
      );

      workerRef.current.onmessage = (e: MessageEvent) => {
        const { type, ...data } = e.data;
        const cb = callbacksRef.current.get(type);
        if (cb) cb(data);
      };

      workerRef.current.onerror = (err) => {
        console.warn('ComputeWorker error:', err);
      };
    } catch (err) {
      console.warn('WebWorker not available, falling back to main thread:', err);
    }

    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const postMessage = useCallback((msg: any) => {
    workerRef.current?.postMessage(msg);
  }, []);

  const onMessage = useCallback((type: string, callback: WorkerCallback) => {
    callbacksRef.current.set(type, callback);
  }, []);

  const isAvailable = useCallback(() => !!workerRef.current, []);

  return { postMessage, onMessage, isAvailable };
}
