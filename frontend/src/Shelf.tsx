import { type CSSProperties, useState } from "react";
import { Link } from "react-router-dom";
import { type Book, rupees, stockText } from "./api";

const CLOTHS = ["red", "green", "navy", "ochre", "plum", "teal", "turmeric", "brick", "slate"];

const hash = (text: string) => [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)!) >>> 0, 7);

/** Every book of one genre is bound in the same cloth. */
export const cloth = (genre: string) => CLOTHS[hash(genre.toLowerCase()) % CLOTHS.length];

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

/** Thicker book, wider spine. Height varies a little so the shelf looks real. */
function spine(book: Book): CSSProperties {
  const width = Math.min(104, Math.round(46 + (book.pages ?? 250) / 22));
  const height = 224 + (hash(book.isbn) % 5) * 10;
  const room = height - 50 - spineAuthor(book).length * 7;
  return {
    "--w": `${width}px`,
    "--h": `${height}px`,
    "--title": `${titleSize(spineTitle(book), width, room).toFixed(1)}px`,
    "--stack": `${84 + (hash(book.isbn) % 6) * 2}%`,
  } as CSSProperties;
}

function label(book: Book) {
  return `${book.title} by ${book.author}. ${rupees(book.price)}. ${stockText(book.stock)}.${book.bestseller ? " Bestseller." : ""}`;
}

export function Shelf({ books, name }: { books: Book[]; name: string }) {
  const [held, setHeld] = useState<Book>();
  return (
    <div className="shelf" onPointerLeave={() => setHeld(undefined)}>
      <ul className="shelf__books" aria-label={name}>
        {books.map((book) => (
          <li key={book.isbn} style={spine(book)}>
            <Link
              to={`/books/${book.isbn}`}
              className={book.stock ? `spine cloth-${cloth(book.genre)}` : "gap"}
              aria-label={label(book)}
              onPointerEnter={() => setHeld(book)}
              onFocus={() => setHeld(book)}
              onBlur={() => setHeld(undefined)}
            >
              {book.stock ? (
                <>
                  <span className="spine__title">{spineTitle(book)}</span>
                  <span className="spine__author">{spineAuthor(book)}</span>
                  {book.bestseller && <span className="spine__ribbon" />}
                </>
              ) : (
                <span className="slip">
                  <span className="slip__title">{book.title}</span>
                  <span className="slip__note">Sold out</span>
                </span>
              )}
            </Link>
          </li>
        ))}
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
