"""Stock the public shop from seed/books.json. Run it again after editing that file."""

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

from sqlalchemy import delete
from sqlalchemy.orm import Session

from models import Book, Movement, Shop

DATA = Path(__file__).parent / "seed" / "books.json"


def seed(session: Session, books: list[dict], movements: list[dict]) -> None:
    """Replace the public shop. Visitors' sandboxes are left alone."""
    session.execute(delete(Shop).where(Shop.token_hash.is_(None)))
    now = datetime.now(UTC)
    shop = Shop(created_at=now)
    session.add(shop)
    session.flush()
    rows = {b["isbn"]: Book(shop_id=shop.id, **b) for b in books}
    session.add_all(rows.values())
    session.flush()
    session.add_all(
        Movement(
            shop_id=shop.id, book_id=rows[m["isbn"]].id, kind=m["kind"], qty=m["qty"],
            unit_price=m["unit_price"], created_at=now - timedelta(days=m["days_ago"]),
        )
        for m in movements
    )
    session.commit()


if __name__ == "__main__":
    from db import engine

    data = json.loads(DATA.read_text(encoding="utf-8"))
    with Session(engine) as session:
        seed(session, data["books"], data["movements"])
    print(f"Stocked {len(data['books'])} books.")
