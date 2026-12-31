import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { Receipt } from "./useMovement";

/** What just happened, with the stock counting to its new number. */
export function ReceiptNote({ receipt, again, onAgain }: { receipt: Receipt; again: string; onAgain: () => void }) {
  const { book, before, text } = receipt;
  const number = useRef<HTMLSpanElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const still = useReducedMotion();

  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (still) return;
    const counting = animate(before, book.stock, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (n) => number.current && (number.current.textContent = String(Math.round(n))),
    });
    return () => counting.stop();
  }, [before, book.stock, still]);

  return (
    <section className="receipt">
      <h1 ref={heading} tabIndex={-1}>
        {text}
      </h1>
      <p>
        <span className="receipt__stock" aria-hidden="true" ref={number}>
          {book.stock}
        </span>
        <span aria-hidden="true">{book.stock === 1 ? "copy" : "copies"} of {book.title} left</span>
        <span className="sr-only">
          {book.stock} left of {book.title}
        </span>
      </p>
      {book.stock === 0 && <p>That was the last one. There is now a gap on the shelf.</p>}
      <div className="actions">
        <button className="btn" onClick={onAgain}>
          {again}
        </button>
        <Link className="btn btn--quiet" to={`/?q=${encodeURIComponent(book.title)}`}>
          See it on the shelf
        </Link>
      </div>
    </section>
  );
}
