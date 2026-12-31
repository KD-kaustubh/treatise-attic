import logging
from typing import Annotated

from fastapi import Cookie, Depends, FastAPI, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

import shop as shops
from db import get_session
from models import Shop
from schemas import BookOut, Category, Ledger, Listing, PurchaseIn, SaleIn, SandboxStatus, Sort, Summary

COOKIE = "sandbox"

app = FastAPI(title="The Treatise Attic", docs_url="/api/docs", redoc_url=None, openapi_url="/api/openapi.json")

DB = Annotated[Session, Depends(get_session)]
Token = Annotated[str | None, Cookie(alias=COOKIE)]
Filter = Annotated[str, Query(max_length=200)]


def current_shop(session: DB, token: Token = None) -> Shop:
    return shops.find_sandbox(session, token) or shops.public_shop(session)


def owner_shop(session: DB, token: Token = None) -> Shop:
    shop = shops.find_sandbox(session, token)
    if shop is None:
        raise shops.problem(401, "Your practice shop has ended. Start a new one to carry on.")
    return shop


Browsing = Annotated[Shop, Depends(current_shop)]
Owning = Annotated[Shop, Depends(owner_shop)]


@app.middleware("http")
async def never_cache(request: Request, call_next):
    response = await call_next(request)  # what you see depends on your cookie
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, error: RequestValidationError):
    """Same shape as every other error: one message and the field it belongs to."""
    first = error.errors()[0]
    field = str(first["loc"][-1])
    message = first["msg"].removeprefix("Value error, ")
    return JSONResponse({"detail": {"message": message, "field": field}}, 422)


@app.exception_handler(OperationalError)
async def database_unavailable(request: Request, error: OperationalError):
    logging.getLogger("uvicorn.error").error("Database unavailable: %s", error.orig)
    return JSONResponse({"detail": {"message": "The shop is still opening. Try again in a few seconds.", "field": None}}, 503)


@app.get("/api/books")
def books(
    session: DB, shop: Browsing, q: Filter = "", category: Category | None = None,
    genre: Filter = "", author: Filter = "", sort: Sort = "genre",
) -> Listing:
    return {
        "books": shops.list_books(session, shop, q=q, category=category, genre=genre, author=author, sort=sort),
        "genres": shops.list_genres(session, shop),
        "authors": shops.list_authors(session, shop),
    }


@app.get("/api/books/{isbn}")
def book(session: DB, shop: Browsing, isbn: str) -> BookOut:
    return shops.get_book(session, shop, isbn)


@app.get("/api/sandbox")
def sandbox_status(session: DB, token: Token = None) -> SandboxStatus:
    shop = shops.find_sandbox(session, token)
    return {"active": shop is not None, "expires_at": shop and shop.expires_at}


@app.post("/api/sandbox", status_code=201)
def start_sandbox(session: DB, response: Response, token: Token = None) -> SandboxStatus:
    token = shops.create_sandbox(session, old_token=token)
    # Browsers treat localhost as secure, so this works in development too.
    response.set_cookie(
        COOKIE, token, max_age=int(shops.SANDBOX_LIFETIME.total_seconds()),
        httponly=True, secure=True, samesite="lax", path="/api",
    )
    return sandbox_status(session, token)


@app.delete("/api/sandbox", status_code=204)
def stop_sandbox(session: DB, response: Response, token: Token = None) -> None:
    shops.end_sandbox(session, token)
    session.commit()
    response.delete_cookie(COOKIE, path="/api", httponly=True, secure=True, samesite="lax")


@app.get("/api/owner/summary")
def owner_summary(session: DB, shop: Owning) -> Summary:
    return shops.summary(session, shop)


@app.post("/api/owner/sales", status_code=201)
def sales(session: DB, shop: Owning, sale: SaleIn) -> BookOut:
    return shops.record_sale(session, shop, sale.isbn, sale.qty)


@app.post("/api/owner/purchases", status_code=201)
def purchases(session: DB, shop: Owning, purchase: PurchaseIn) -> BookOut:
    if purchase.book:
        return shops.add_book(session, shop, purchase.book, purchase.qty, purchase.unit_cost)
    return shops.restock(session, shop, purchase.isbn, purchase.qty, purchase.unit_cost)


@app.get("/api/owner/movements")
def movements(session: DB, shop: Owning, before: Annotated[int | None, Query(ge=1, le=2**31 - 1)] = None) -> Ledger:
    return shops.list_movements(session, shop, before)
