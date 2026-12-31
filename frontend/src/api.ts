import { useEffect, useState } from "react";

export type Category = "fiction" | "non-fiction";
export type Book = {
  isbn: string;
  title: string;
  author: string;
  category: Category;
  genre: string;
  year: number | null;
  pages: number | null;
  price: number;
  bestseller: boolean;
  stock: number;
};
export type Listing = { books: Book[]; genres: { name: string; category: Category; count: number }[]; authors: string[] };
export type Movement = {
  id: number;
  kind: "sale" | "purchase";
  qty: number;
  unit_price: number;
  created_at: string;
  isbn: string;
  title: string;
  author: string;
};
export type Ledger = { movements: Movement[]; more: boolean };
export type Day = { date: string; revenue: number; units: number };
export type Summary = { days: Day[]; revenue: number; units: number; titles: number; copies: number; low_stock: Book[] };
export type Sandbox = { active: boolean; expires_at: string | null };

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly field: string | null = null) {
    super(message);
  }
}

const OFFLINE = "Can't reach the shop. Check your connection and try again.";

export async function api<T>(path: string, init?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: init?.method,
      signal: init?.signal,
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new ApiError(OFFLINE, 0);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.detail?.message ?? "The shop had a problem. Try again in a moment.", response.status, data?.detail?.field);
  }
  return data;
}

export const ALL_BOOKS = "/books?q=&genre=&author=&sort=genre";

const RETRIES = 3;

/** The last answers, so going back shows the page at once, at the height you left it. Always checked again. */
const seen = new Map<string, unknown>();

/** Loads a path. Keeps the last result on screen while the next one loads, and waits out a database that is waking up. */
export function useApi<T>(path: string | null, version = 0) {
  const key = `${version} ${path}`;
  const [state, setState] = useState<{ data?: T; /** the path data came from */ of?: string | null; error?: ApiError; loading: boolean }>(() => ({
    data: seen.get(key) as T,
    of: path,
    loading: true,
  }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    let timer = 0;
    const load = (left: number) => {
      api<T>(path, { signal: controller.signal }).then(
        (data) => {
          if (controller.signal.aborted) return;
          if (seen.size > 40) seen.clear();
          seen.set(key, data);
          setState({ data, of: path, loading: false });
        },
        (error) => {
          if (controller.signal.aborted) return;
          const waking = error.status === 0 || error.status >= 500;
          if (waking && left > 0) timer = window.setTimeout(() => load(left - 1), 1200);
          else setState({ error, loading: false });
        },
      );
    };
    setState((previous) => (seen.has(key) ? { data: seen.get(key) as T, of: path, loading: true } : { data: previous.data, of: previous.of, loading: true }));
    load(RETRIES);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, version, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const copies = (n: number) => (n === 1 ? "1 copy" : `${n} copies`);
export const stockText = (n: number) => (n === 0 ? "Sold out" : `${copies(n)} left`);
