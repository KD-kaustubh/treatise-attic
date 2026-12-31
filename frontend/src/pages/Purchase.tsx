import { type HTMLAttributes, type InputHTMLAttributes, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { type Book, copies, type Listing, rupees, useApi } from "../api";
import { BookPicker } from "../BookPicker";
import { Field, Problem } from "../parts";
import { ReceiptNote } from "../ReceiptNote";
import { useShop } from "../shop";
import { useMovement } from "../useMovement";

const BLANK = { isbn: "", title: "", author: "", category: "fiction", genre: "", year: "", pages: "", price: "", bestseller: false };
const REQUIRED = { isbn: "Enter the ISBN from the back cover.", title: "Enter the title.", author: "Enter the author.", genre: "Enter a genre.", price: "Enter the selling price." };

export default function Purchase() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("isbn");
  const { version } = useShop();
  const { data: linked } = useApi<Book>(wanted ? `/books/${encodeURIComponent(wanted)}` : null);
  const { data: listing } = useApi<Listing>("/books", version);
  const [isNew, setIsNew] = useState(false);
  const [book, setBook] = useState<Book>();
  const [draft, setDraft] = useState(BLANK);
  const [qty, setQty] = useState("5");
  const [cost, setCost] = useState("");
  const { send, busy, error, fail, fieldError, receipt, reset } = useMovement("/owner/purchases");
  useEffect(() => {
    if (linked) setBook(linked);
  }, [linked]);

  if (receipt)
    return (
      <ReceiptNote
        receipt={receipt}
        again="Record another purchase"
        onAgain={() => {
          reset();
          setBook(undefined);
          setDraft(BLANK);
          setQty("5");
          setCost("");
          setParams({}, { replace: true });
        }}
      />
    );

  const text = (
    name: Exclude<keyof typeof BLANK, "bestseller" | "category">, label: string,
    extra?: InputHTMLAttributes<HTMLInputElement> & { hint?: string },
  ) => {
    const { hint, ...input } = extra ?? {};
    return (
      <Field label={label} name={name} error={fieldError(name)} hint={hint}>
        <input id={name} value={draft[name]} onChange={(e) => setDraft({ ...draft, [name]: e.target.value })} {...invalid(name, hint)} {...input} />
      </Field>
    );
  };
  const invalid = (name: string, hint?: string): HTMLAttributes<HTMLInputElement> => ({
    "aria-invalid": Boolean(fieldError(name)),
    "aria-describedby": fieldError(name) || hint ? `${name}-note` : undefined,
  });
  const number = { type: "number", inputMode: "numeric", min: 1 } as const;

  return (
    <form
      className="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!isNew && !book) return fail("Choose the book you bought.", "isbn");
        if (isNew) {
          for (const [name, message] of Object.entries(REQUIRED))
            if (!String(draft[name as keyof typeof REQUIRED]).trim()) return fail(message, name);
        }
        const count = Number(qty);
        if (!Number.isInteger(count) || count < 1) return fail("Enter how many copies you bought.", "qty");
        if (!(Number(cost) >= 1)) return fail("Enter what you paid for each copy.", "unit_cost");
        const what = isNew
          ? { book: { ...draft, price: Number(draft.price), year: draft.year ? Number(draft.year) : null, pages: draft.pages ? Number(draft.pages) : null } }
          : { isbn: book!.isbn };
        send({ ...what, qty: count, unit_cost: Number(cost) }, (after) => ({
          text: `Bought ${copies(count)} for ${rupees(count * Number(cost))}`,
          before: after.stock - count,
        }));
      }}
    >
      <h1>Record a purchase</h1>
      <fieldset className="choice">
        <legend>What did you buy?</legend>
        <label>
          <input type="radio" name="kind" checked={!isNew} onChange={() => (setIsNew(false), reset())} />
          More copies of a book in the shop
        </label>
        <label>
          <input type="radio" name="kind" checked={isNew} onChange={() => (setIsNew(true), reset())} />A new book
        </label>
      </fieldset>

      {isNew ? (
        <>
          {text("isbn", "ISBN", { hint: "10 or 13 digits. Hyphens are fine.", maxLength: 30, autoComplete: "off" })}
          {text("title", "Title", { maxLength: 200 })}
          {text("author", "Author", { maxLength: 120, list: "authors" })}
          <div className="row">
            <Field label="Section" name="new-category">
              <select id="new-category" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                <option value="fiction">Fiction</option>
                <option value="non-fiction">Non-fiction</option>
              </select>
            </Field>
            {text("genre", "Genre", { maxLength: 60, list: "genres" })}
          </div>
          <div className="row">
            {text("price", "Selling price (₹)", { ...number, max: 100000 })}
            {text("year", "First published (optional)", { ...number, max: 2100 })}
            {text("pages", "Pages (optional)", { ...number, max: 10000 })}
          </div>
          <label className="check">
            <input type="checkbox" checked={draft.bestseller} onChange={(e) => setDraft({ ...draft, bestseller: e.target.checked })} />
            Mark as a bestseller
          </label>
          <datalist id="authors">{listing?.authors.map((a) => <option key={a} value={a} />)}</datalist>
          <datalist id="genres">{listing?.genres.map((g) => <option key={g.name} value={g.name} />)}</datalist>
        </>
      ) : (
        <BookPicker book={book} onPick={setBook} error={fieldError("isbn")} />
      )}

      <div className="row">
        <Field label="Copies bought" name="qty" error={fieldError("qty")}>
          <input id="qty" {...number} max={1000} value={qty} onChange={(e) => setQty(e.target.value)} {...invalid("qty")} />
        </Field>
        <Field label="Cost per copy (₹)" name="unit_cost" error={fieldError("unit_cost")}>
          <input id="unit_cost" {...number} max={100000} value={cost} onChange={(e) => setCost(e.target.value)} {...invalid("unit_cost")} />
        </Field>
      </div>
      {error && !error.field && <Problem error={error} />}
      <button className="btn" disabled={busy}>
        {busy ? "Recording" : "Record purchase"}
      </button>
    </form>
  );
}
