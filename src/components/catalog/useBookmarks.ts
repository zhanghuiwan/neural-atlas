"use client";

import { useSyncExternalStore } from "react";

const key = "neural-atlas:bookmarks";
let fallback: string | undefined;

function snapshot() {
  try {
    return fallback ?? localStorage.getItem(key) ?? "";
  } catch {
    return fallback ?? "";
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(key, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(key, refresh);
  };
}

export function useBookmarks() {
  const saved = new Set(
    useSyncExternalStore(subscribe, snapshot, () => "")
      .split(",")
      .filter(Boolean),
  );
  function toggle(slug: string) {
    const items = new Set(snapshot().split(",").filter(Boolean));
    if (items.has(slug)) items.delete(slug);
    else items.add(slug);
    const value = [...items].join(",");
    try {
      localStorage.setItem(key, value);
      fallback = undefined;
    } catch {
      fallback = value;
    }
    window.dispatchEvent(new Event(key));
  }
  return { saved, toggle, temporary: fallback !== undefined };
}
