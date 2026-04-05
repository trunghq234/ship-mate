"use client";

import { useEffect, useRef, useCallback } from "react";

const DRAFT_KEY = "ship-mate-order-draft";

export type OrderDraft = {
  customerId: string;
  customerVatRate: number;
  note: string;
  items: {
    sku: string;
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
  }[];
  savedAt: number;
};

export function saveDraft(draft: Omit<OrderDraft, "savedAt">) {
  // Only save if there's meaningful data
  const hasItems = draft.items.some((i) => i.sku.trim());
  if (!draft.customerId && !hasItems) {
    localStorage.removeItem(DRAFT_KEY);
    return;
  }
  const data: OrderDraft = { ...draft, savedAt: Date.now() };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
}

export function loadDraft(): OrderDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as OrderDraft;
    // Expire after 24 hours
    if (Date.now() - draft.savedAt > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export function useAutoSaveDraft(
  getData: () => Omit<OrderDraft, "savedAt">,
  enabled: boolean = true
) {
  const timerRef = useRef<NodeJS.Timeout>(undefined);
  const getDataRef = useRef(getData);
  getDataRef.current = getData;

  const save = useCallback(() => {
    if (!enabled) return;
    saveDraft(getDataRef.current());
  }, [enabled]);

  // Debounced auto-save on data change
  const scheduleAutoSave = useCallback(() => {
    if (!enabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(save, 2000);
  }, [save, enabled]);

  // Save on page unload
  useEffect(() => {
    if (!enabled) return;
    const handleBeforeUnload = () => save();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [save, enabled]);

  return { scheduleAutoSave };
}
