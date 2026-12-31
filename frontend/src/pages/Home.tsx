import { ArrowLeft, LibraryBig, List, Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigationType, useSearchParams } from "react-router-dom";
import { ALL_BOOKS, type Listing, useApi } from "../api";
import { Catalogue } from "../Catalogue";
import { Directory } from "../Directory";
import { Problem } from "../parts";
import { EmptyShelf, frontRow, isPhone, Shelf, stillness, taken } from "../Shelf";
import { useShop, useTitle } from "../shop";
import { CARDS, SHELVES, shelfOf } from "../shelves";

const SORTS = {
  genre: "Genre",
  title: "Title",
  author: "Author",
  price_low: "Price, low to high",
  price_high: "Price, high to low",
  year: "Newest first",
};

const STEP = 60;

let arrived = false;
let lastWidth = 1100;

export default function Home() {
  const { version, sandbox } = useShop();
  const [params, setParams] = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const asList = get("view") === "list";
  // A list is easiest to scan by title; shelves are arranged by subject.
  const usual = asList ? "title" : "genre";
  const sort = get("sort") in SORTS ? get("sort") : usual;
  const category = ["fiction", "non-fiction"].includes(get("category")) ? get("category") : "";

  const set = (changes: Record<string, string>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [name, value] of Object.entries(changes)) value ? next.set(name, value) : next.delete(name);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  // Type freely; the address and the shelf follow once you pause.
  const [text, setText] = useState(get("q"));
  const typed = useRef(text);
  useEffect(() => {
    if (get("q") !== typed.current) setText((typed.current = get("q")));
  }, [params]);
  useEffect(() => {
    if (text === typed.current) return;
    const timer = setTimeout(() => {
      typed.current = text;
      set({ q: text });
    }, 200);
    return () => clearTimeout(timer);
  }, [text]);

  const shelf = SHELVES.find((s) => s.slug === get("shelf"));
  const card = CARDS.find((c) => c.slug === get("card"));
  useTitle(shelf?.name ?? card?.title);

  const query = new URLSearchParams({ q: get("q"), genre: get("genre"), author: get("author"), sort });
  if (category) query.set("category", category);
  const path = `/books?${query}`;
  const { data, of, error, retry } = useApi<Listing>(path, version);

  const filtered = Boolean(get("q") || get("genre") || get("author") || category || shelf || card);
  const books = (data?.books ?? []).filter((b) => (!shelf || shelfOf(b.genre) === shelf) && (!card || card.test(b)));
  // Until a search is answered, the shelves stay as they are.
  const grouped = of === ALL_BOOKS && !shelf && !card && !asList;
  const bays = SHELVES.map((s) => ({ shelf: s, books: books.filter((b) => shelfOf(b.genre) === s) })).filter((b) => b.books.length);
  const show = Math.max(STEP, Number(get("show")) || 0);

  // Each shelf shows one full row, so it has to know how wide the wall is.
  const wall = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(lastWidth);
  const walled = grouped && Boolean(data);
  useLayoutEffect(() => {
    if (!wall.current) return;
    const measure = () => setWidth((lastWidth = wall.current!.clientWidth));
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(wall.current);
    return () => watcher.disconnect();
  }, [walled]);

  // Coming back from a book: it slides into its place, and the keyboard continues from there.
  const back = useNavigationType() === "POP";
  useEffect(() => {
    if (!back || !taken.isbn || !data) return;
    const book = document.querySelector<HTMLElement>(`[data-isbn="${taken.isbn}"]`);
    taken.isbn = "";
    book?.focus({ preventScroll: true });
    if (!book?.matches(".spine") || stillness()) return;
    const out = isPhone() ? "translateX(18px)" : "translateY(-18px)";
    book.animate({ transform: [out, "none"] }, { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }, [Boolean(data)]);

  // Once per visit, the first shelf is stacked in front of you.
  const [arriving, setArriving] = useState(!arrived);
  const loaded = Boolean(data);
  useEffect(() => {
    if (!loaded) return;
    arrived = true;
    const timer = setTimeout(() => setArriving(false), 1500);
    return () => clearTimeout(timer);
  }, [loaded]);

  return (
    <>
      {shelf || card ? (
        <section className="hero hero--shelf">
          <Link className="link" to="/">
            <ArrowLeft aria-hidden="true" size={18} /> All shelves
          </Link>
          <h1>{shelf?.name ?? card!.title}</h1>
          {card && <p>Books {card.note}.</p>}
        </section>
      ) : (
        <section className="hero">
          <h1>Pull a book off the shelf</h1>
          <div className="hero__side">
            <p>
              A small bookshop of Indian writing and old favourites. A ribbon marks a bestseller, and a paper slip keeps the
              place of a book that has sold out.
            </p>
            {!sandbox?.active && (
              <Link className="btn" to="/owner">
                Try running the shop
              </Link>
            )}
          </div>
        </section>
      )}

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field field--search">
          <label htmlFor="q">Title, author or ISBN</label>
          <div className="search">
            <Search aria-hidden="true" size={20} />
            <input id="q" type="search" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="category">Section</label>
          <select id="category" value={category} onChange={(e) => set({ category: e.target.value, genre: "" })}>
            <option value="">Everything</option>
            <option value="fiction">Fiction</option>
            <option value="non-fiction">Non-fiction</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="genre">Genre</label>
          <select id="genre" value={get("genre")} onChange={(e) => set({ genre: e.target.value })}>
            <option value="">Any genre</option>
            {data?.genres
              .filter((g) => !category || g.category === category)
              .map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name} ({g.count})
                </option>
              ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="author">Author</label>
          <select id="author" value={get("author")} onChange={(e) => set({ author: e.target.value })}>
            <option value="">Any author</option>
            {data?.authors.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sort">Arrange by</label>
          <select id="sort" value={sort} onChange={(e) => set({ sort: e.target.value === usual ? "" : e.target.value })}>
            {Object.entries(SORTS).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div className="count">
        <p role="status">
          {data && (books.length === 1 ? "1 book" : `${books.length} books`)}
          {data && grouped && ` on ${bays.length} shelves`}
        </p>
        {filtered && (
          <button className="link" onClick={() => setParams(asList ? { view: "list" } : {}, { replace: true })}>
            <X aria-hidden="true" size={18} /> Clear filters
          </button>
        )}
        <div className="view" role="group" aria-label="View">
          <button aria-pressed={!asList} onClick={() => set({ view: "" })}>
            <LibraryBig aria-hidden="true" size={18} /> Shelf
          </button>
          <button aria-pressed={asList} onClick={() => set({ view: "list" })}>
            <List aria-hidden="true" size={18} /> Catalogue
          </button>
        </div>
      </div>

      {error ? (
        <Problem error={error} retry={retry} />
      ) : !data ? (
        <EmptyShelf />
      ) : books.length === 0 ? (
        <div className="note">
          <h2>Nothing on the shelf matches</h2>
          <p>Try a shorter word, or clear the filters to see every book.</p>
        </div>
      ) : asList ? (
        <Catalogue books={books} order={of !== path ? undefined : sort === "title" || sort === "author" ? sort : undefined} />
      ) : grouped ? (
        <div className="floor">
          <Directory entries={bays.map((b) => ({ shelf: b.shelf, count: b.books.length }))} />
          <div ref={wall}>
            {bays.map((bay, i) => {
              const tucked = CARDS.find((c) => c.on === bay.shelf.slug);
              const count = tucked ? books.filter(tucked.test).length : 0;
              const row = frontRow(bay.books, width, count > 0);
              return (
                <section key={bay.shelf.slug} id={bay.shelf.slug} className={arriving && i === 0 ? "bay is-arriving" : "bay"}>
                  <div className="bay__head">
                    <h2 tabIndex={-1}>{bay.shelf.name}</h2>
                    {row.length < bay.books.length && (
                      <Link className="link" to={`/?shelf=${bay.shelf.slug}`} aria-label={`Show all ${bay.books.length} in ${bay.shelf.name}`}>
                        Show all {bay.books.length}
                      </Link>
                    )}
                  </div>
                  <Shelf
                    name={bay.shelf.name}
                    books={row}
                    card={
                      count > 0 && (
                        <Link className="card" to={`/?card=${tucked!.slug}`}>
                          <span className="card__title">{tucked!.title}</span>
                          <span>
                            {count} {count === 1 ? "book" : "books"} {tucked!.note}
                          </span>
                        </Link>
                      )
                    }
                  />
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <Shelf name="Books found" books={books.slice(0, show)} />
          {books.length > show && (
            <button className="btn btn--quiet more" onClick={() => set({ show: String(show + STEP) })}>
              Show {Math.min(STEP, books.length - show)} more
            </button>
          )}
        </>
      )}
      <p className="small">Prices and stock are sample values.</p>
    </>
  );
}
