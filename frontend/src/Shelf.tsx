import { type CSSProperties, type ReactNode, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { type Book, rupees, stockText } from "./api";
import { shelfOf } from "./shelves";

const hash = (text: string) => [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)!) >>> 0, 7);

/** Every book on one shelf is bound in the same cloth. */
export const cloth = (genre: string) => `cloth-${shelfOf(genre).cloth}`;

/** The way back: which list a book was opened from, and how many books ago. */
export type Trail = { from: string; depth: number };
export type BookLinkState = Trail & { book: Book };

/** The book last taken down, and where its spine stood, so it can turn into its cover and later go back. */
export const taken: { isbn: string; from: DOMRect | null } = { isbn: "", from: null };

export const isPhone = () => matchMedia("(max-width: 700px)").matches;
export const stillness = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Surname only. Nothing when it would not fit, or the title already says it ("Lonely Planet India"). */
function spineAuthor({ author, title }: Book) {
  const surname = author.match(/(?:\b(?:du|de|van|von) )?\S+$/)?.[0] ?? author;
  return title.includes(author) || surname.length > 14 ? "" : surname;
}

/** Very long titles are cut at a word. The link's label and the strip below still give all of it. */
function spineTitle({ title }: Book) {
  return title.length <= 56 ? title : `${title.slice(0, 54).replace(/\s+\S*$/, "")}…`;
}

/** The largest type that fits the title on one to three lines, in the space above the author's name. */
function titleSize(title: string, width: number, room: number) {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const sizes = [1, 2, 3].map((lines) =>
    Math.min(
      25,
      (width - 10) / (lines * 1.14),
      room / (longest * 0.6),
      (room * lines) / ((title.length + (lines - 1) * longest * 0.6) * 0.56),
    ),
  );
  return Math.max(11, ...sizes);
}

const thickness = (book: Book) => Math.min(104, Math.round(46 + (book.pages ?? 250) / 22));

/** Thicker book, wider spine. Height varies a little so the shelf looks real. */
export function spine(book: Book): CSSProperties {
  const width = thickness(book);
  const height = 224 + (hash(book.isbn) % 5) * 10;
  const room = height - 50 - spineAuthor(book).length * 7;
  return {
    "--w": `${width}px`,
    "--h": `${height}px`,
    "--title": `${titleSize(spineTitle(book), width, room).toFixed(1)}px`,
    "--stack": `${84 + (hash(book.isbn) % 6) * 2}%`,
  } as CSSProperties;
}

export function SpineText({ book }: { book: Book }) {
  return (
    <>
      <span className="spine__title">{spineTitle(book)}</span>
      <span className="spine__author">{spineAuthor(book)}</span>
      {book.bestseller && <span className="spine__ribbon" />}
    </>
  );
}

const CARD = 150;

/** The front of a shelf: bestsellers first, as many as fit in one row. */
export function frontRow(books: Book[], width: number, card: boolean) {
  const front = [...books].sort((a, b) => Number(b.bestseller) - Number(a.bestseller));
  if (isPhone()) return front.slice(0, 5);
  let room = width - 28 - (card ? CARD : 0);
  const end = front.findIndex((book) => (room -= thickness(book)) < 0);
  return end < 0 ? front : front.slice(0, end);
}

function label(book: Book) {
  return `${book.title} by ${book.author}. ${rupees(book.price)}. ${stockText(book.stock)}.${book.bestseller ? " Bestseller." : ""}`;
}

type Props = { books: Book[]; name: string; trail?: Trail; card?: ReactNode; /** this one is in your hands */ out?: string };

export function Shelf({ books, name, trail, card, out }: Props) {
  const [held, setHeld] = useState<Book>();
  const { search } = useLocation();
  const way = trail ?? { from: `/${search}`, depth: 1 };
  return (
    <div className="shelf" onPointerLeave={() => setHeld(undefined)}>
      <ul className="shelf__books" aria-label={name}>
        {books.map((book) =>
          book.isbn === out ? (
            <li key={book.isbn} style={spine(book)} aria-current="true">
              <span className="gap">
                <span className="gap__note">In your hands</span>
                <span className="sr-only">: {book.title}</span>
              </span>
            </li>
          ) : (
            <li key={book.isbn} style={spine(book)}>
              <Link
                to={`/books/${book.isbn}`}
                state={{ ...way, book } satisfies BookLinkState}
                data-isbn={book.isbn}
                className={book.stock ? `spine ${cloth(book.genre)}` : "gap"}
                aria-label={label(book)}
                onClick={(e) => Object.assign(taken, { isbn: book.isbn, from: book.stock ? e.currentTarget.getBoundingClientRect() : null })}
                onPointerEnter={() => setHeld(book)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHeld(book)}
                onBlur={() => setHeld(undefined)}
              >
                {book.stock ? (
                  <SpineText book={book} />
                ) : (
                  <span className="slip">
                    <span className="slip__title">{book.title}</span>
                    <span className="slip__note">Sold out</span>
                  </span>
                )}
              </Link>
            </li>
          ),
        )}
        {card && <li className="shelf__card">{card}</li>}
      </ul>
      {held && (
        <p className="held" aria-hidden="true">
          <strong>{held.title}</strong>
          <span>{held.author}</span>
          <span>{held.genre}</span>
          <span>{rupees(held.price)}</span>
          <span>{stockText(held.stock)}</span>
          {held.bestseller && <span className="held__best">Bestseller</span>}
        </p>
      )}
    </div>
  );
}

export function EmptyShelf() {
  return (
    <div className="shelf shelf--loading" role="status">
      <span className="sr-only">Opening the shop</span>
      <ul className="shelf__books" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <li key={i} style={{ "--w": `${48 + ((i * 37) % 40)}px`, "--h": `${212 + ((i * 7) % 5) * 12}px` } as CSSProperties}>
            <span className="spine" />
          </li>
        ))}
      </ul>
    </div>
  );
}
