import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { type Book, copies, rupees, useApi } from "../api";
import { BookPicker } from "../BookPicker";
import { Field, Problem } from "../parts";
import { ReceiptNote } from "../ReceiptNote";
import { useMovement } from "../useMovement";

export default function Sale() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("isbn");
  const { data: linked } = useApi<Book>(wanted ? `/books/${encodeURIComponent(wanted)}` : null);
  const [book, setBook] = useState<Book>();
  const [qty, setQty] = useState("1");
  const { send, busy, error, fail, fieldError, receipt, reset } = useMovement("/owner/sales");
  useEffect(() => {
    if (linked) setBook(linked);
  }, [linked]);

  if (receipt)
    return (
      <ReceiptNote
        receipt={receipt}
        again="Record another sale"
        onAgain={() => {
          reset();
          setBook(undefined);
          setQty("1");
          setParams({}, { replace: true });
        }}
      />
    );

  const count = Number(qty);
  return (
    <form
      className="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!book) return fail("Choose the book that was sold.", "isbn");
        if (!Number.isInteger(count) || count < 1) return fail("Enter how many copies were sold.", "qty");
        send({ isbn: book.isbn, qty: count }, (after) => ({
          text: `Sold ${copies(count)} for ${rupees(count * after.price)}`,
          before: after.stock + count,
        }));
      }}
    >
      <h1>Record a sale</h1>
      <BookPicker book={book} onPick={setBook} error={fieldError("isbn")} needsStock />
      <Field label="Copies sold" name="qty" error={fieldError("qty")}>
        <input
          id="qty" type="number" inputMode="numeric" min={1} max={1000} value={qty} onChange={(e) => setQty(e.target.value)}
          aria-invalid={Boolean(fieldError("qty"))} aria-describedby={fieldError("qty") && "qty-note"}
        />
      </Field>
      {book && count > 0 && <p className="total">Total {rupees(count * book.price)}</p>}
      {error && !error.field && <Problem error={error} />}
      <button className="btn" disabled={busy}>
        {busy ? "Recording" : "Record sale"}
      </button>
    </form>
  );
}
