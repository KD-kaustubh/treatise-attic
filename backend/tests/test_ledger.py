from concurrent.futures import ThreadPoolExecutor

import pytest

import shop as shop_module
from conftest import ISBN

NEW = {
    "isbn": "0-19-852663-6", "title": "New Book", "author": "Someone", "category": "fiction",
    "genre": "Horror", "year": 1999, "pages": 120, "price": 150, "bestseller": False,
}


@pytest.fixture
def owner(visitor):
    return visitor(sandbox=True)


def sell(client, isbn, qty=1):
    return client.post("/api/owner/sales", json={"isbn": isbn, "qty": qty})


def buy(client, **body):
    return client.post("/api/owner/purchases", json={"qty": 3, "unit_cost": 90} | body)


def history(client):
    return client.get("/api/owner/movements").json()["movements"]


def test_sale_lowers_stock_and_is_remembered(owner):
    isbn = ISBN["Harry's Book"]
    response = sell(owner, isbn, 2)
    assert response.status_code == 201
    assert response.json()["stock"] == 3
    newest = history(owner)[0]
    assert (newest["title"], newest["kind"], newest["qty"], newest["unit_price"]) == ("Harry's Book", "sale", 2, 100)
    assert len(history(owner)) == 3


def test_selling_the_last_copy_keeps_the_book(owner):
    isbn = ISBN["The Last Copy"]
    assert sell(owner, isbn).json()["stock"] == 0
    assert owner.get(f"/api/books/{isbn}").json()["stock"] == 0


def test_cannot_sell_more_than_there_is(owner):
    isbn = ISBN["Harry's Book"]
    response = sell(owner, isbn, 6)
    assert response.status_code == 409
    assert response.json()["detail"] == {"message": "Only 5 copies left.", "field": "qty"}
    assert owner.get(f"/api/books/{isbn}").json()["stock"] == 5
    assert len(history(owner)) == 2


def test_two_sales_of_the_last_copy_at_once(owner):
    isbn = ISBN["The Last Copy"]
    with ThreadPoolExecutor(8) as pool:
        codes = sorted(r.status_code for r in pool.map(lambda _: sell(owner, isbn), range(8)))
    assert codes == [201] + [409] * 7
    assert owner.get(f"/api/books/{isbn}").json()["stock"] == 0


@pytest.mark.parametrize("qty", [0, -1, 1001, "many", None])
def test_bad_quantities(owner, qty):
    isbn = ISBN["Harry's Book"]
    for response in (sell(owner, isbn, qty), buy(owner, isbn=isbn, qty=qty)):
        assert response.status_code == 422
        assert response.json()["detail"]["field"] == "qty"


def test_restock(owner):
    isbn = ISBN["गोदान"]
    assert buy(owner, isbn=isbn).json()["stock"] == 3
    assert history(owner)[0]["kind"] == "purchase"


def test_new_book_joins_the_shelf_and_its_menus(owner):
    assert buy(owner, book=NEW).status_code == 201
    listing = owner.get("/api/books", params={"genre": "Horror"}).json()
    assert [(b["title"], b["isbn"], b["stock"]) for b in listing["books"]] == [("New Book", "9780198526636", 3)]
    assert "Horror" in {g["name"] for g in listing["genres"]}


def test_known_isbn_suggests_a_restock(owner):
    response = buy(owner, book=NEW | {"isbn": "978-0-306-40615-7"})
    assert response.status_code == 409
    assert response.json()["detail"]["field"] == "isbn"
    assert "Harry's Book" in response.json()["detail"]["message"]


def test_new_book_reuses_existing_spelling_of_genre_and_author(owner):
    assert buy(owner, book=NEW | {"genre": " classic ", "author": "PREMCHAND"}).status_code == 201
    listing = owner.get("/api/books", params={"q": "New Book"}).json()
    assert (listing["books"][0]["genre"], listing["books"][0]["author"]) == ("Classic", "Premchand")
    assert [g["name"].lower() for g in listing["genres"]].count("classic") == 1


@pytest.mark.parametrize(
    ("field", "value"),
    [("isbn", "123"), ("title", "   "), ("title", "x" * 201), ("title", "a\x00b"), ("price", 0), ("category", "other"), ("year", 3000)],
)
def test_bad_new_books(owner, field, value):
    response = buy(owner, book=NEW | {field: value})
    assert response.status_code == 422
    assert response.json()["detail"]["field"] == field


def test_purchase_is_a_restock_or_a_new_book_not_both(owner):
    assert buy(owner).status_code == 422
    assert buy(owner, isbn=ISBN["गोदान"], book=NEW).status_code == 422


def test_summary_counts_sales_only(owner):
    before = owner.get("/api/owner/summary").json()
    assert (before["revenue"], before["units"], len(before["days"])) == (200, 2, 30)
    buy(owner, isbn=ISBN["गोदान"])
    sell(owner, ISBN["The Last Copy"])
    after = owner.get("/api/owner/summary").json()
    assert (after["revenue"], after["units"]) == (450, 3)
    assert (after["days"][-1]["revenue"], after["days"][-1]["units"]) == (250, 1)
    assert {b["title"] for b in after["low_stock"]} == {"The Last Copy", "गोदान"}


def test_ledger_pages(owner, monkeypatch):
    monkeypatch.setattr(shop_module, "PAGE_SIZE", 1)
    first = owner.get("/api/owner/movements").json()
    assert (first["movements"][0]["kind"], first["more"]) == ("sale", True)
    second = owner.get("/api/owner/movements", params={"before": first["movements"][0]["id"]}).json()
    assert (second["movements"][0]["kind"], second["more"]) == ("purchase", False)


def test_sandbox_size_limits(owner, monkeypatch):
    monkeypatch.setattr(shop_module, "MAX_BOOKS", 4)
    assert buy(owner, book=NEW).status_code == 409
    monkeypatch.setattr(shop_module, "MAX_MOVEMENTS", 2)
    isbn = ISBN["Harry's Book"]
    assert sell(owner, isbn).status_code == 409
    assert owner.get(f"/api/books/{isbn}").json()["stock"] == 5


def test_summary_survives_very_large_sales(owner):
    big = NEW | {"price": 100_000}
    assert buy(owner, book=big, qty=1000).status_code == 201
    for _ in range(24):
        assert buy(owner, isbn=NEW["isbn"], qty=1000).status_code == 201
    for _ in range(25):
        assert sell(owner, NEW["isbn"], 1000).status_code == 201
    assert owner.get("/api/owner/summary").json()["revenue"] == 25 * 1000 * 100_000 + 200
