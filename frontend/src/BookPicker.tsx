import { useEffect, useId, useState } from "react";
import { type Book, type Listing, rupees, stockText, useApi } from "./api";
import { useShop } from "./shop";

/** Search the shop and choose one book. */
export function BookPicker({ book, onPick, error, needsStock }: { book?: Book; onPick: (book?: Book) => void; error?: string; needsStock?: boolean }) {
  const { version } = useShop();
  const id = useId();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);
  const { data } = useApi<Listing>(query ? `/books?${new URLSearchParams({ q: query, sort: "title" })}` : null, version);
  const found = query ? (data?.books ?? []) : [];

  if (book)
    return (
      <div className="picked">
        <p>
          <strong>{book.title}</strong>
          <span className="sub">
            {book.author}, {rupees(book.price)}, {stockText(book.stock)}
          </span>
        </p>
        <button type="button" className="link" onClick={() => onPick(undefined)}>
          Change book
        </button>
      </div>
    );

  return (
    <div className="field">
      <label htmlFor={id}>Book</label>
      <input
        id={id} type="search" autoComplete="off" maxLength={200} value={text} onChange={(e) => setText(e.target.value)}
        aria-describedby={`${id}-note`} aria-invalid={Boolean(error)}
      />
      <p className={error ? "error" : "hint"} id={`${id}-note`} role={error ? "alert" : undefined}>
        {error ?? "Type part of the title or author, or paste an ISBN."}
      </p>
      <p className="sr-only" role="status">{query && data && `${found.length} found`}</p>
      {found.length > 0 && (
        <ul className="matches">
          {found.slice(0, 6).map((b) => (
            <li key={b.isbn}>
              <button type="button" disabled={needsStock && b.stock === 0} onClick={() => onPick(b)}>
                <strong>{b.title}</strong>
                <span className="sub">
                  {b.author}, {stockText(b.stock)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query && data && found.length === 0 && <p>No book in the shop matches that.</p>}
    </div>
  );
}
