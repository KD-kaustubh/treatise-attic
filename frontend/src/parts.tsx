import { Moon, RotateCcw, Sun } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "./api";
import { useShop } from "./shop";

export function Problem({ error, retry }: { error: ApiError; retry?: () => void }) {
  return (
    <div className="note" role="alert">
      <p>{error.message}</p>
      {retry && (
        <button className="btn btn--quiet" onClick={retry}>
          <RotateCcw aria-hidden="true" size={18} /> Try again
        </button>
      )}
    </div>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      className="icon-btn"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
        setTheme(next);
      }}
    >
      {theme === "dark" ? <Sun aria-hidden="true" size={20} /> : <Moon aria-hidden="true" size={20} />}
    </button>
  );
}

function SandboxBar() {
  const { sandbox, end } = useShop();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!sandbox?.active) return null;
  return (
    <aside className="sandbox" aria-label="Your practice shop">
      <p>{error || "This is your own copy of the shop. It is deleted after 24 hours."}</p>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await end();
            navigate("/");
          } catch (e) {
            setError((e as Error).message);
          }
          setBusy(false);
        }}
      >
        End and delete it
      </button>
    </aside>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  // Start each page at the top, and let screen readers know it changed.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top">
        <Link className="brand" to="/">
          The Treatise Attic
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Shelf
          </NavLink>
          <NavLink to="/owner">Owner</NavLink>
          <NavLink to="/then-and-now">Then and now</NavLink>
        </nav>
        <ThemeToggle />
      </header>
      <SandboxBar />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

export function Field({
  label, name, error, hint, children,
}: { label: string; name: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && !error && (
        <p className="hint" id={`${name}-note`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="error" id={`${name}-note`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
