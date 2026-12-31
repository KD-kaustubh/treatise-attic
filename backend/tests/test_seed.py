import json

from isbn import normalise_isbn
from schemas import NewBook
from seed import DATA, seed

data = json.loads(DATA.read_text(encoding="utf-8"))


def test_every_book_is_complete_and_unique():
    isbns = [b["isbn"] for b in data["books"]]
    assert len(set(isbns)) == len(isbns) > 50
    for book in data["books"]:
        NewBook(**{k: v for k, v in book.items() if k != "stock"})
        assert normalise_isbn(book["isbn"]) == book["isbn"]
        assert book["stock"] >= 0


def test_history_is_about_books_we_stock():
    assert {m["isbn"] for m in data["movements"]} <= {b["isbn"] for b in data["books"]}


def test_seeding_twice_leaves_one_shop_and_keeps_sandboxes(session, visitor):
    seed(session, **data)
    client = visitor(sandbox=True)
    seed(session, **data)
    assert client.get("/api/owner/summary").json()["revenue"] > 0
    assert len(visitor().get("/api/books").json()["books"]) == len(data["books"])
