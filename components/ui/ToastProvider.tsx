"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type ToastIntent = 'success' | 'error' | 'info';

export interface ToastOptions {
  id?: string;
  title?: string;
  description?: string;
  intent?: ToastIntent;
  duration?: number;
}

export interface Toast extends ToastOptions {
  id: string;
  createdAt: number;
}

interface ToastContextValue {
  push: (toast: ToastOptions) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, number>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
    if (timers.current[id]) {
      window.clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const push = useCallback<ToastContextValue['push']>((toast) => {
    const id = toast.id ?? generateId();
    const intent = toast.intent ?? 'info';
    const duration = toast.duration ?? (intent === 'error' ? 6000 : 4000);
    const now = Date.now();

    setToasts((prev) => [...prev, { ...toast, id, intent, duration, createdAt: now }]);

    timers.current[id] = window.setTimeout(() => dismiss(id), duration);

    return id;
  }, [dismiss]);

  const clear = useCallback(() => {
    Object.values(timers.current).forEach((timer) => window.clearTimeout(timer));
    timers.current = {};
    setToasts([]);
  }, []);

  useEffect(() => () => clear(), [clear]);

  const value = useMemo(() => ({ push, dismiss, clear }), [push, dismiss, clear]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`pointer-events-auto w-full max-w-sm rounded-2xl border shadow-lg backdrop-blur px-4 py-3 text-sm transition-all ${
                  toast.intent === 'success'
                    ? 'border-emerald-200/60 bg-emerald-50/80 text-emerald-900'
                    : toast.intent === 'error'
                      ? 'border-red-200/70 bg-red-50/90 text-red-900'
                      : 'border-gray-200/70 bg-white/80 text-gray-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    {toast.title && <div className="font-medium leading-tight">{toast.title}</div>}
                    {toast.description && <p className="mt-1 text-xs leading-snug text-gray-600">{toast.description}</p>}
                  </div>
                  <button
                    onClick={() => dismiss(toast.id)}
                    className="text-xs uppercase tracking-wide text-gray-500 hover:text-gray-800"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}
