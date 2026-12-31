"""Everything the shop can do: find books, keep sandboxes, record sales and purchases."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import delete, func, insert, literal, or_, select, text, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from isbn import normalise_isbn
from models import Book, Movement, Shop
from schemas import NewBook

SANDBOX_LIFETIME = timedelta(hours=24)
MAX_SANDBOXES = 1000
MAX_BOOKS = 800
MAX_MOVEMENTS = 2000
PAGE_SIZE = 50
LOW_STOCK = 3
SUMMARY_DAYS = 30

SORTS = {
    "genre": (Book.category, Book.genre, Book.author, Book.title),
    "title": (Book.title,),
    "author": (Book.author, Book.title),
    "price_low": (Book.price, Book.title),
    "price_high": (Book.price.desc(), Book.title),
    "year": (Book.year.desc().nulls_last(), Book.title),
}


def problem(status: int, message: str, field: str | None = None) -> HTTPException:
    return HTTPException(status, {"message": message, "field": field})


# Finding books


def list_books(session: Session, shop: Shop, *, q="", category=None, genre=None, author=None, sort="genre") -> list[Book]:
    query = select(Book).where(Book.shop_id == shop.id).order_by(*SORTS[sort])
    if q := q.strip():
        if "\x00" in q:  # Postgres text cannot hold it, so nothing can match
            return []
        matches = [Book.title.icontains(q, autoescape=True), Book.author.icontains(q, autoescape=True)]
        try:
            matches.append(Book.isbn == normalise_isbn(q))
        except ValueError:
            pass
        query = query.where(or_(*matches))
    if category:
        query = query.where(Book.category == category)
    if genre:
        query = query.where(func.lower(Book.genre) == genre.replace("\x00", "").lower())
    if author:
        query = query.where(func.lower(Book.author) == author.replace("\x00", "").lower())
    return list(session.scalars(query))


def list_genres(session: Session, shop: Shop):
    return session.execute(
        select(Book.genre.label("name"), func.min(Book.category).label("category"), func.count().label("count"))
        .where(Book.shop_id == shop.id)
        .group_by(Book.genre)
        .order_by(Book.genre)
    ).mappings().all()


def list_authors(session: Session, shop: Shop) -> list[str]:
    return list(session.scalars(select(Book.author).where(Book.shop_id == shop.id).distinct().order_by(Book.author)))


def get_book(session: Session, shop: Shop, isbn: str) -> Book:
    try:
        isbn = normalise_isbn(isbn)
    except ValueError:
        raise problem(404, "No book here has that ISBN.", "isbn") from None
    book = session.scalar(select(Book).where(Book.shop_id == shop.id, Book.isbn == isbn))
    if book is None:
        raise problem(404, "No book here has that ISBN.", "isbn")
    return book


# Sandboxes


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def public_shop(session: Session) -> Shop:
    shop = session.scalar(select(Shop).where(Shop.token_hash.is_(None)))
    if shop is None:
        raise problem(503, "The shop has no books yet. Run seed.py to stock it.")
    return shop


def find_sandbox(session: Session, token: str | None) -> Shop | None:
    if not token:
        return None
    return session.scalar(select(Shop).where(Shop.token_hash == _hash(token), Shop.expires_at > func.now()))


def end_sandbox(session: Session, token: str | None) -> None:
    if token:
        session.execute(delete(Shop).where(Shop.token_hash == _hash(token)))


def create_sandbox(session: Session, old_token: str | None = None) -> str:
    """Copy the public shop for one visitor and return the token that opens it."""
    session.execute(delete(Shop).where(Shop.expires_at <= func.now()))
    end_sandbox(session, old_token)
    # shortcut: two visitors at the same instant can pass the limit by one or two, use a lock if it must be exact
    if session.scalar(select(func.count()).where(Shop.token_hash.is_not(None))) >= MAX_SANDBOXES:
        raise problem(503, "Every practice shop is in use right now. Try again in an hour.")

    source = public_shop(session)
    token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    copy = Shop(token_hash=_hash(token), created_at=now, expires_at=now + SANDBOX_LIFETIME)
    session.add(copy)
    session.flush()

    columns = [c.name for c in Book.__table__.columns if c.name not in ("id", "shop_id")]
    session.execute(
        insert(Book).from_select(
            ["shop_id", *columns],
            select(literal(copy.id), *(getattr(Book, c) for c in columns)).where(Book.shop_id == source.id),
        )
    )
    # Move the sample history forward so it always ends today.
    session.execute(
        text("""
            INSERT INTO movements (shop_id, book_id, kind, qty, unit_price, created_at)
            SELECT :copy, mine.id, m.kind, m.qty, m.unit_price, m.created_at + (:now - :source_created)
            FROM movements m
            JOIN books theirs ON theirs.id = m.book_id
            JOIN books mine ON mine.shop_id = :copy AND mine.isbn = theirs.isbn
            WHERE m.shop_id = :source
            ORDER BY m.created_at, m.id
        """),
        {"copy": copy.id, "source": source.id, "now": now, "source_created": source.created_at},
    )
    session.commit()
    return token


# Sales and purchases


def record_sale(session: Session, shop: Shop, isbn: str, qty: int) -> Book:
    book = get_book(session, shop, isbn)
    _check_ledger_has_room(session, shop)
    # One statement checks and lowers the stock, so two tills cannot sell the same copy.
    sold = session.scalar(
        update(Book).where(Book.id == book.id, Book.stock >= qty).values(stock=Book.stock - qty).returning(Book.id)
    )
    if sold is None:
        session.refresh(book)
        left = {0: "This book is sold out.", 1: "Only 1 copy left."}.get(book.stock, f"Only {book.stock} copies left.")
        raise problem(409, left, "qty")
    return _write_movement(session, shop, book, "sale", qty, book.price)


def restock(session: Session, shop: Shop, isbn: str, qty: int, unit_cost: int) -> Book:
    book = get_book(session, shop, isbn)
    _check_ledger_has_room(session, shop)
    session.execute(update(Book).where(Book.id == book.id).values(stock=Book.stock + qty))
    return _write_movement(session, shop, book, "purchase", qty, unit_cost)


def add_book(session: Session, shop: Shop, new: NewBook, qty: int, unit_cost: int) -> Book:
    _check_ledger_has_room(session, shop)
    if session.scalar(select(func.count()).where(Book.shop_id == shop.id)) >= MAX_BOOKS:
        raise problem(409, f"This practice shop is full at {MAX_BOOKS} titles.")
    values = new.model_dump()
    # "fantasy" and "Fantasy" are one genre: keep the spelling already on the shelf.
    for name in ("genre", "author"):
        column = getattr(Book, name)
        known = session.scalar(
            select(column).where(Book.shop_id == shop.id, func.lower(column) == values[name].lower()).limit(1)
        )
        values[name] = known or values[name]
    book = Book(shop_id=shop.id, stock=qty, **values)
    session.add(book)
    try:
        session.flush()
    except IntegrityError:
        session.rollback()
        title = get_book(session, shop, new.isbn).title
        raise problem(409, f"“{title}” already has this ISBN. Restock it instead.", "isbn") from None
    return _write_movement(session, shop, book, "purchase", qty, unit_cost)


def _check_ledger_has_room(session: Session, shop: Shop) -> None:
    if session.scalar(select(func.count()).where(Movement.shop_id == shop.id)) >= MAX_MOVEMENTS:
        raise problem(409, "This practice shop's ledger is full. End it and start a new one.")


def _write_movement(session: Session, shop: Shop, book: Book, kind: str, qty: int, unit_price: int) -> Book:
    session.add(Movement(shop_id=shop.id, book_id=book.id, kind=kind, qty=qty, unit_price=unit_price))
    session.commit()
    session.refresh(book)
    return book


# The ledger


def list_movements(session: Session, shop: Shop, before: int | None = None):
    query = (
        select(Movement.id, Movement.kind, Movement.qty, Movement.unit_price, Movement.created_at)
        .add_columns(Book.isbn, Book.title, Book.author)
        .join(Book, Book.id == Movement.book_id)
        .where(Movement.shop_id == shop.id)
        .order_by(Movement.id.desc())
        .limit(PAGE_SIZE + 1)
    )
    if before is not None:
        query = query.where(Movement.id < before)
    rows = session.execute(query).mappings().all()
    return {"movements": rows[:PAGE_SIZE], "more": len(rows) > PAGE_SIZE}


def summary(session: Session, shop: Shop) -> dict:
    days = session.execute(
        text("""
            WITH days AS (
                SELECT generate_series(today - (:days - 1), today, interval '1 day')::date AS date
                FROM (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today) t
            )
            SELECT days.date,
                   coalesce(sum(m.qty * m.unit_price), 0)::bigint AS revenue,
                   coalesce(sum(m.qty), 0)::bigint AS units
            FROM days
            LEFT JOIN movements m ON m.shop_id = :shop AND m.kind = 'sale'
                AND (m.created_at AT TIME ZONE 'Asia/Kolkata')::date = days.date
            GROUP BY days.date ORDER BY days.date
        """),
        {"shop": shop.id, "days": SUMMARY_DAYS},
    ).mappings().all()
    books = list_books(session, shop, sort="title")
    return {
        "days": days,
        "revenue": sum(d["revenue"] for d in days),
        "units": sum(d["units"] for d in days),
        "titles": len(books),
        "copies": sum(b.stock for b in books),
        "low_stock": sorted((b for b in books if b.stock <= LOW_STOCK), key=lambda b: b.stock),
    }
