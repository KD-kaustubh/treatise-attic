import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { api, type ApiError, type Sandbox, useApi } from "./api";

type Shop = {
  /** undefined until we know */
  sandbox?: Sandbox;
  error?: ApiError;
  /** goes up whenever the books may have changed */
  version: number;
  start: () => Promise<void>;
  end: () => Promise<void>;
  changed: () => void;
};

const ShopContext = createContext<Shop | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const { data: sandbox, error } = useApi<Sandbox>("/sandbox", version);
  const changed = () => setVersion((n) => n + 1);
  const start = async () => {
    await api("/sandbox", { method: "POST" });
    changed();
  };
  const end = async () => {
    await api("/sandbox", { method: "DELETE" });
    changed();
  };
  return <ShopContext value={{ sandbox, error, version, start, end, changed }}>{children}</ShopContext>;
}

export function useShop() {
  return useContext(ShopContext)!;
}

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | The Treatise Attic` : "The Treatise Attic";
  }, [title]);
}
