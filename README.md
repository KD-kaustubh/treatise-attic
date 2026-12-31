# The Treatise Attic

A small bookshop you can browse as a customer or run as the owner. I first wrote it in 2022 as a class 12 project: a Python terminal program with a MySQL table. This is the same idea, rebuilt as a web app.

![The shelf: books drawn as cloth-bound spines](docs/shelf.png)

## What you can do

- **Browse the shelves.** 511 books stand on 12 shelves, and every spine is a book. Its width comes from the page count, its colour from the shelf, and a ribbon marks a bestseller. Search by title, author or ISBN, or switch to a plain catalogue.
- **Take a book down.** The spine turns round and becomes the cover, with its neighbours shown below. Going back returns you to the same place on the shelf.
- **Run the shop.** "Open my shop" gives you a private copy with a few weeks of past sales. Record sales and purchases, add books, and read the ledger. Nobody else sees your changes, and the copy is deleted after 24 hours.
- **Compare then and now.** `/then-and-now` puts the 2022 code beside today's.

![The owner's account book](docs/owner.png)

## What changed since 2022

| 2022 | Now |
|---|---|
| 65 copies of the same query, one per genre and author | One query; menus are read from the books |
| 7 of 24 authors failed when typed as the menu showed them | Case never matters, and you choose from a list |
| Input pasted into SQL | Values are always sent separately |
| Selling a book deleted it | Stock goes down and the ledger remembers |
| Owner password in the source code | A private, temporary shop per visitor |

The original program is in [`docs/2022/project.py`](docs/2022/project.py), with its passwords masked.

## Run it

You need Docker, [uv](https://docs.astral.sh/uv/) and Node 22 or newer.

```bash
docker compose up -d --wait

cd backend
uv run alembic upgrade head
uv run python seed.py
uv run uvicorn main:app --port 8010

# in a second terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5180. Use Chrome or Firefox: the sandbox cookie is `Secure`, and Safari does not accept those on localhost.

Tests use a separate `attic_test` database in the same container:

```bash
cd backend
uv run pytest
```

## How it works

- **Backend:** FastAPI, SQLAlchemy and Postgres. The rules live in `backend/shop.py`.
- **Frontend:** React and TypeScript with plain CSS. The shelf is `frontend/src/Shelf.tsx`; which genre stands on which shelf is set in `frontend/src/shelves.ts`.
- **Sandboxes:** opening a shop copies the public one. The browser holds a random key in an HttpOnly cookie, and the database keeps only its hash. Expired copies are deleted when the next one is made.
- **Selling the last copy:** one SQL statement checks the stock and lowers it, so two simultaneous sales cannot both succeed.

To change the public catalogue, edit `backend/seed/books.json` and run `seed.py` again.

## Deploy

`vercel.json` deploys both parts as one Vercel project, using Vercel Services (in beta). Set `DATABASE_URL` to a Postgres database, then run the migration and `seed.py` against it once.

## Data

ISBNs and page counts come from [Open Library](https://openlibrary.org). Many titles were picked from [Wikidata](https://www.wikidata.org) lists. Genres and years of first publication were set by hand. Prices, stock and past sales are made up. Fonts are Rozha One and Hind by the Indian Type Foundry.
