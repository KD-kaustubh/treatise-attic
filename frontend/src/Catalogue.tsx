import { Link, useLocation } from "react-router-dom";
import { type Book, rupees, stockText } from "./api";
import { stillness, taken } from "./Shelf";

const LETTERS = ["A–C", "D–F", "G–I", "J–L", "M–O", "P–R", "S–U", "V–Z"];

/** Which chip a title or name falls under. */
function range(text: string) {
  const first = text.normalize("NFD").replace(/^[^\p{L}\p{N}]+/u, "")[0]?.toUpperCase() ?? "";
  if (first >= "A" && first <= "Z") return LETTERS[Math.min(7, Math.floor((first.charCodeAt(0) - 65) / 3))];
  return /\d/.test(first) ? "0–9" : "अ–ह";
}

/** The same books as a plain list, with jumps when it is in alphabetical order. */
export function Catalogue({ books, order }: { books: Book[]; order?: "title" | "author" }) {
  const { search } = useLocation();
  const starts = new Map<string, string>();
  if (order) for (const book of books) if (!starts.has(range(book[order]))) starts.set(range(book[order]), book.isbn);
  const chips = starts.size > 1 && books.length > 30;

  return (
    <>
      {chips && (
        <nav className="chips" aria-label={`Jump by ${order}`}>
          {[...starts].map(([name, isbn]) => (
            <a
              key={name}
              href={`#row-${isbn}`}
              onClick={(e) => {
                e.preventDefault();
                const row = document.getElementById(`row-${isbn}`);
                row?.scrollIntoView({ behavior: stillness() ? "instant" : "smooth" });
                row?.querySelector("a")?.focus({ preventScroll: true });
              }}
            >
              {name}
            </a>
          ))}
        </nav>
      )}
      <table className="catalogue">
        <thead>
          <tr>
            <th scope="col">Book</th>
            <th scope="col">Genre</th>
            <th scope="col" className="num">First published</th>
            <th scope="col" className="num">Price</th>
            <th scope="col" className="num">Stock</th>
          </tr>
        </thead>
        <tbody>
          {books.map((book) => (
              <tr key={book.isbn} id={`row-${book.isbn}`}>
                <td>
                  <Link
                    to={`/books/${book.isbn}`}
                    state={{ from: `/${search}`, depth: 1, book }}
                    data-isbn={book.isbn}
                    onClick={() => Object.assign(taken, { isbn: book.isbn, from: null })}
                  >
                    {book.title}
                  </Link>
                  <span className="sub">{book.author}</span>
                </td>
                <td>{book.genre}</td>
                <td className="num">{book.year}</td>
                <td className="num">{rupees(book.price)}</td>
                <td className={book.stock ? "num" : "num left--none"}>{stockText(book.stock)}</td>
              </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
