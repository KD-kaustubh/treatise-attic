import { useState } from "react";
import { Link } from "react-router-dom";
import { type Book, copies, type Listing, rupees, type Summary, useApi } from "../api";
import { Problem } from "../parts";
import { SalesChart } from "../SalesChart";
import { useShop } from "../shop";

export default function Stock() {
  const { version } = useShop();
  const summary = useApi<Summary>("/owner/summary", version);
  const listing = useApi<Listing>("/books?sort=title", version);
  const [find, setFind] = useState("");

  const error = summary.error ?? listing.error;
  if (error) return <Problem error={error} retry={() => (summary.retry(), listing.retry())} />;
  if (!summary.data || !listing.data) return <p role="status">Adding up the sales</p>;

  const { revenue, units, days, low_stock: low, titles, copies: held } = summary.data;
  const wanted = find.trim().toLowerCase();
  const rows = listing.data.books.filter((b) => `${b.title} ${b.author} ${b.genre}`.toLowerCase().includes(wanted));

  return (
    <>
      <h1>
        {rupees(revenue)} from {copies(units)} sold in 30 days
      </h1>
      <SalesChart days={days} />

      {low.length > 0 && (
        <section>
          <h2>Running low</h2>
          <ul className="low">
            {low.slice(0, 8).map((b) => (
              <li key={b.isbn}>
                <span>
                  {b.title} <Left stock={b.stock} />
                </span>
                <Link to={`/owner/purchase?isbn=${b.isbn}`} aria-label={`Restock ${b.title}`}>
                  Restock
                </Link>
              </li>
            ))}
          </ul>
          {low.length > 8 && <p className="hint">And {low.length - 8} more with three copies or fewer, listed below.</p>}
        </section>
      )}

      <section>
        <h2>All stock</h2>
        <p>
          {titles} titles, {copies(held)}.
        </p>
        <div className="field field--find">
          <label htmlFor="find">Find in stock</label>
          <input id="find" type="search" value={find} onChange={(e) => setFind(e.target.value)} />
        </div>
        <table className="stock">
          <thead>
            <tr>
              <th scope="col">Book</th>
              <th scope="col">Genre</th>
              <th scope="col" className="num">Price</th>
              <th scope="col" className="num">Stock</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.isbn}>
                <td>
                  <Link to={`/books/${b.isbn}`}>{b.title}</Link>
                  <span className="sub">{b.author}</span>
                </td>
                <td className="stock__genre">{b.genre}</td>
                <td className="num">{rupees(b.price)}</td>
                <td className="num">
                  <Left stock={b.stock} />
                </td>
                <td className="stock__actions">
                  {b.stock > 0 && (
                    <Link to={`/owner/sale?isbn=${b.isbn}`} aria-label={`Sell ${b.title}`}>
                      Sell
                    </Link>
                  )}
                  <Link to={`/owner/purchase?isbn=${b.isbn}`} aria-label={`Restock ${b.title}`}>
                    Restock
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p>No book in stock matches “{find}”.</p>}
      </section>
    </>
  );
}

function Left({ stock }: { stock: Book["stock"] }) {
  if (stock === 0) return <span className="left left--none">Sold out</span>;
  return <span className={stock <= 3 ? "left left--low" : "left"}>{stock} left</span>;
}
