import "@fontsource/rozha-one/400.css";
import "@fontsource/hind/400.css";
import "@fontsource/hind/500.css";
import "@fontsource/hind/600.css";
import "./theme.css";
import "./app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Link, RouterProvider } from "react-router-dom";
import { Layout } from "./parts";
import BookPage from "./pages/BookPage";
import Home from "./pages/Home";
import Ledger from "./pages/Ledger";
import Owner from "./pages/Owner";
import Purchase from "./pages/Purchase";
import Sale from "./pages/Sale";
import Stock from "./pages/Stock";
import ThenAndNow from "./pages/ThenAndNow";
import { ShopProvider } from "./shop";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/books/:isbn", element: <BookPage /> },
      {
        path: "/owner",
        element: <Owner />,
        children: [
          { index: true, element: <Stock /> },
          { path: "sale", element: <Sale /> },
          { path: "purchase", element: <Purchase /> },
          { path: "ledger", element: <Ledger /> },
        ],
      },
      { path: "/then-and-now", element: <ThenAndNow /> },
      {
        path: "*",
        element: (
          <div className="note">
            <h1>There is nothing at this address</h1>
            <p>The link may be old or mistyped.</p>
            <Link className="btn" to="/">
              Go to the shelf
            </Link>
          </div>
        ),
      },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ShopProvider>
      <RouterProvider router={router} />
    </ShopProvider>
  </StrictMode>,
);
