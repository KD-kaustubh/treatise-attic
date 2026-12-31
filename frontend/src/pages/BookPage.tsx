import { ArrowLeft } from "lucide-react";
import { type MouseEvent, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ALL_BOOKS, type Book, copies, type Listing, rupees, useApi } from "../api";
import { Problem } from "../parts";
import { type BookLinkState, cloth, isPhone, Shelf, spine, SpineText, stillness, taken } from "../Shelf";
import { useShop, useTitle } from "../shop";
import { shelfOf } from "../shelves";

export default function BookPage() {
  const { isbn } = useParams();
  return <OneBook key={isbn} isbn={isbn!} />;
}

function OneBook({ isbn }: { isbn: string }) {
  const { version, sandbox } = useShop();
  const state = useLocation().state as BookLinkState | null;
  const { data, error, retry } = useApi<Book>(`/books/${encodeURIComponent(isbn)}`, version);
  // The shelf already knew this book, so there is nothing to wait for.
  const book = data ?? state?.book;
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
      <BackToShelf state={state} />
      <article className="book">
        <Cover book={book} />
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
      <Neighbours book={book} state={state} />
    </>
  );
}

/** Goes back to the list you came from: same filters, same place. */
function BackToShelf({ state }: { state: BookLinkState | null }) {
  const navigate = useNavigate();
  const back = (e: MouseEvent) => {
    if (!state?.depth || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    navigate(-state.depth);
  };
  return (
    <Link className="link" to={state?.from ?? "/"} onClick={back}>
      <ArrowLeft aria-hidden="true" size={18} /> Back to the shelf
    </Link>
  );
}

/** The spine you picked turns to face you and becomes the cover. */
function Cover({ book }: { book: Book }) {
  const whole = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const cover = whole.current!;
    const box = cover.getBoundingClientRect();
    const phone = isPhone();
    const scale = box.height / side.current!.offsetHeight;
    if (!phone) side.current!.style.transform = `translateZ(${-side.current!.offsetWidth * scale}px) rotateY(-90deg) scale(${scale})`;

    const start = taken.isbn === book.isbn ? taken.from : null;
    if (!start || stillness()) return;
    // The new page opens at its top, so measure from there.
    const top = start.top - (box.top + scrollY);
    const from = phone
      ? `translate3d(${start.left - box.left}px, ${top}px, 0) scale(${start.width / box.width}) rotateX(75deg)`
      : `translate3d(${start.right - box.left}px, ${top}px, 0) scale3d(${Array(3).fill(start.height / box.height)}) rotateY(90deg)`;
    const to = `translate3d(0, 0, 0) ${phone ? "scale(1) rotateX(0)" : "scale3d(1, 1, 1) rotateY(0)"}`;
    const turning = cover.animate(
      { transform: [`perspective(1400px) ${from}`, `perspective(1400px) ${to}`] },
      { duration: 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
    const text = cover.nextElementSibling!.animate({ opacity: [0, 1] }, { duration: 140, delay: 100, fill: "backwards" });
    turning.onfinish = () => (taken.from = null);
    return () => {
      turning.cancel();
      text.cancel();
    };
  }, []);

  return (
    <div className="whole" ref={whole} aria-hidden="true">
      <div className={`cover ${cloth(book.genre)}`}>
        <span className="cover__title" style={{ fontSize: book.title.length > 34 ? "1.7rem" : undefined }}>
          {book.title}
        </span>
        <span className="cover__author">{book.author}</span>
      </div>
      <span className={`spine whole__side ${cloth(book.genre)}`} style={spine(book)} ref={side}>
        <SpineText book={book} />
      </span>
    </div>
  );
}

/** What stands either side of this book, with the gap it left. */
function Neighbours({ book, state }: { book: Book; state: BookLinkState | null }) {
  const { version } = useShop();
  const { data } = useApi<Listing>(ALL_BOOKS, version);
  const shelf = shelfOf(book.genre);
  const row = data?.books.filter((b) => shelfOf(b.genre) === shelf) ?? [];
  const at = row.findIndex((b) => b.isbn === book.isbn);
  if (at < 0 || row.length < 2) return null;
  // About as many as fill one board, never fewer than two each side.
  const reach = Math.max(2, Math.min(8, Math.floor(innerWidth / 170)));
  const first = Math.max(0, Math.min(at - reach, row.length - 2 * reach - 1));
  return (
    <section className="beside">
      <h2>Beside it on the shelf</h2>
      <Shelf
        name={`Beside it: ${shelf.name}`}
        books={row.slice(first, first + 2 * reach + 1)}
        out={book.isbn}
        trail={{ from: state?.from ?? "/", depth: state?.depth ? state.depth + 1 : 0 }}
      />
      <Link className="link" to={`/?shelf=${shelf.slug}`}>
        All {row.length} in {shelf.name}
      </Link>
    </section>
  );
}
