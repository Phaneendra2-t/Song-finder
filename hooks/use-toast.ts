"use client";

import * as React from "react";

export interface ToastItem {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
}

type Listener = (toasts: ToastItem[]) => void;

let memoryToasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function notify() {
  for (const listener of listeners) {
    listener([...memoryToasts]);
  }
}

export function toast(input: Omit<ToastItem, "id">) {
  const id = Math.random().toString(36).slice(2, 10);
  const item: ToastItem = { id, variant: "default", ...input };
  memoryToasts = [item, ...memoryToasts].slice(0, 5);
  notify();

  setTimeout(() => {
    dismissToast(id);
  }, 4000);

  return { id, dismiss: () => dismissToast(id) };
}

export function dismissToast(id: string) {
  memoryToasts = memoryToasts.filter((t) => t.id !== id);
  notify();
}

export function useToast() {
  const [toasts, setToasts] = React.useState<ToastItem[]>(memoryToasts);

  React.useEffect(() => {
    listeners.add(setToasts);
    return () => {
      listeners.delete(setToasts);
    };
  }, []);

  return {
    toasts,
    toast,
    dismiss: dismissToast,
  };
}
