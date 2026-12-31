import { useRef, useState } from "react";
import { api, ApiError, type Book } from "./api";
import { useShop } from "./shop";

export type Receipt = { text: string; before: number; book: Book };

/** Sends one sale or purchase. A second press while the first is on its way does nothing. */
export function useMovement(path: string) {
  const { changed } = useShop();
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [receipt, setReceipt] = useState<Receipt>();

  const send = async (body: unknown, describe: (book: Book) => Omit<Receipt, "book">) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const book = await api<Book>(path, { method: "POST", body });
      setReceipt({ book, ...describe(book) });
      changed();
    } catch (e) {
      setError(e as ApiError);
      if ((e as ApiError).status === 401) changed(); // the practice shop ended: show the way back in
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const fail = (message: string, field: string) => setError(new ApiError(message, 422, field));
  const fieldError = (name: string) => (error?.field === name ? error.message : undefined);
  const reset = () => (setReceipt(undefined), setError(undefined));
  return { send, busy, error, fail, fieldError, receipt, reset };
}
