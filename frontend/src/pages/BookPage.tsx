import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { type Book, copies, rupees, useApi } from "../api";
import { Problem } from "../parts";
import { cloth } from "../Shelf";
import { useShop, useTitle } from "../shop";

export default function BookPage() {
  const { isbn } = useParams();
  const { version, sandbox } = useShop();
  const { data: book, error, retry } = useApi<Book>(`/books/${encodeURIComponent(isbn!)}`, version);
  useTitle(book?.title);

  if (error?.status === 404)
    return (
      <div className="note">
        <h1>No book here has that ISBN</h1>
        <p>It may have been added in a practice shop that has ended.</p>
        <Link className="btn" to="/">
          Back to the shelf
        </Link>
      </div>
    );
  if (error) return <Problem error={error} retry={retry} />;
  if (!book) return <p role="status">Finding the book</p>;

  return (
    <>
      <Link className="link" to="/">
        <ArrowLeft aria-hidden="true" size={18} /> Back to the shelf
      </Link>
      <article className="book">
        <div className={`cover cloth-${cloth(book.genre)}`} aria-hidden="true">
          <span className="cover__title" style={{ fontSize: book.title.length > 34 ? "1.7rem" : undefined }}>
            {book.title}
          </span>
          <span className="cover__author">{book.author}</span>
        </div>
        <div className="book__text">
          <h1>{book.title}</h1>
          <p className="book__author">
            by <Link to={`/?author=${encodeURIComponent(book.author)}`}>{book.author}</Link>
          </p>
          <p className="book__price">{rupees(book.price)}</p>
          <p className={book.stock ? "in-stock" : "sold-out"}>
            {book.stock ? `${copies(book.stock)} in the shop` : "Sold out. The last copy went home with someone."}
          </p>
          {sandbox?.active && (
            <div className="actions">
              {book.stock > 0 && (
                <Link className="btn" to={`/owner/sale?isbn=${book.isbn}`}>
                  Record a sale
                </Link>
              )}
              <Link className={book.stock ? "btn btn--quiet" : "btn"} to={`/owner/purchase?isbn=${book.isbn}`}>
                Restock
              </Link>
            </div>
          )}
          <dl className="facts">
            <div>
              <dt>Genre</dt>
              <dd>
                <Link to={`/?genre=${encodeURIComponent(book.genre)}`}>{book.genre}</Link>
              </dd>
            </div>
            {book.bestseller && (
              <div>
                <dt>Recommendation</dt>
                <dd>Bestseller</dd>
              </div>
            )}
            {book.year && (
              <div>
                <dt>First published</dt>
                <dd>{book.year}</dd>
              </div>
            )}
            {book.pages && (
              <div>
                <dt>Pages</dt>
                <dd>{book.pages.toLocaleString("en-IN")}</dd>
              </div>
            )}
            <div>
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </div>
          </dl>
        </div>
      </article>
    </>
  );
}
