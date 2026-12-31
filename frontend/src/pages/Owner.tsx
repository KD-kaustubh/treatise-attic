import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Problem } from "../parts";
import { useShop, useTitle } from "../shop";

/** The owner's account book. Without a practice shop it is closed, with a way to open one. */
export default function Owner() {
  const { sandbox, error: offline, start, changed } = useShop();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useTitle("Owner");

  if (offline) return <Problem error={offline} retry={changed} />;
  if (!sandbox) return <p role="status">Opening the account book</p>;
  if (!sandbox.active)
    return (
      <section className="closed">
        <h1>Run the shop for a day</h1>
        <p>
          You get your own copy of the shop, with its books and a few weeks of past sales. Sell, restock and add books as
          you like. Nobody else sees your changes, and the copy is deleted after 24 hours.
        </p>
        <button
          className="btn btn--string"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await start();
            } catch (e) {
              setError((e as Error).message);
            }
            setBusy(false);
          }}
        >
          {busy ? "Opening your shop" : "Open my shop"}
        </button>
        {error && <p role="alert">{error}</p>}
      </section>
    );

  return (
    <div className="khata">
      <nav className="tabs" aria-label="Owner">
        <NavLink to="/owner" end>
          Stock
        </NavLink>
        <NavLink to="/owner/sale">Record a sale</NavLink>
        <NavLink to="/owner/purchase">Record a purchase</NavLink>
        <NavLink to="/owner/ledger">Ledger</NavLink>
      </nav>
      <div className="page">
        <Outlet />
      </div>
    </div>
  );
}
