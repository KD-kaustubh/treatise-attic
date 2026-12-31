import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { type Listing, useApi } from "../api";
import { Problem } from "../parts";
import { EmptyShelf, Shelf } from "../Shelf";
import { useShop, useTitle } from "../shop";

const SORTS = {
  genre: "Genre",
  title: "Title",
  author: "Author",
  price_low: "Price, low to high",
  price_high: "Price, high to low",
  year: "Newest first",
};

let arrived = false;

export default function Home() {
  useTitle();
  const { version, sandbox } = useShop();
  const [params, setParams] = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const sort = get("sort") in SORTS ? get("sort") : "genre";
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

  const query = new URLSearchParams({ q: get("q"), genre: get("genre"), author: get("author"), sort });
  if (category) query.set("category", category);
  const { data, error, retry } = useApi<Listing>(`/books?${query}`, version);

  const filtered = Boolean(get("q") || get("genre") || get("author") || category);
  const books = data?.books ?? [];
  const grouped = sort === "genre" && !filtered;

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
          <select id="sort" value={sort} onChange={(e) => set({ sort: e.target.value === "genre" ? "" : e.target.value })}>
            {Object.entries(SORTS).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div className="count">
        <p role="status">{data && (books.length === 1 ? "1 book" : `${books.length} books`)}</p>
        {filtered && (
          <button className="link" onClick={() => setParams({}, { replace: true })}>
            <X aria-hidden="true" size={18} /> Clear filters
          </button>
        )}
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
      ) : grouped ? (
        (["fiction", "non-fiction"] as const).map((section) => (
          <section key={section} className={arriving && section === "fiction" ? "section is-arriving" : "section"}>
            <h2>{section === "fiction" ? "Fiction" : "Non-fiction"}</h2>
            <Shelf name={section} books={books.filter((b) => b.category === section)} />
          </section>
        ))
      ) : (
        <Shelf name="Books found" books={books} />
      )}
      <p className="small">Prices and stock are sample values.</p>
    </>
  );
}
