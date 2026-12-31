from sqlalchemy import text

import shop as shop_module
from conftest import ISBN

TITLE = "Harry's Book"


def stock(client, title=TITLE):
    return next(b["stock"] for b in client.get("/api/books").json()["books"] if b["title"] == title)


def sell(client, isbn, qty=1):
    return client.post("/api/owner/sales", json={"isbn": isbn, "qty": qty})


def test_owner_pages_need_a_sandbox(visitor):
    client = visitor()
    assert client.get("/api/owner/summary").status_code == 401
    assert client.get("/api/owner/movements").status_code == 401
    assert sell(client, ISBN[TITLE]).status_code == 401
    assert client.post("/api/owner/purchases", json={"isbn": ISBN[TITLE], "qty": 1, "unit_cost": 1}).status_code == 401


def test_sandbox_starts_as_a_copy_with_history(visitor):
    client = visitor(sandbox=True)
    assert client.get("/api/sandbox").json()["active"] is True
    assert len(client.get("/api/books").json()["books"]) == 4
    assert [m["kind"] for m in client.get("/api/owner/movements").json()["movements"]] == ["sale", "purchase"]


def test_history_looks_recent_however_old_the_public_shop_is(visitor, shop):
    shop.execute(text("UPDATE shops SET created_at = created_at - interval '400 days'"))
    shop.execute(text("UPDATE movements SET created_at = created_at - interval '400 days'"))
    shop.commit()
    assert visitor(sandbox=True).get("/api/owner/summary").json()["units"] == 2


def test_changes_stay_in_one_sandbox(visitor):
    a, b, public = visitor(sandbox=True), visitor(sandbox=True), visitor()
    assert sell(a, ISBN[TITLE]).status_code == 201
    assert (stock(a), stock(b), stock(public)) == (4, 5, 5)


def test_a_book_added_in_one_sandbox_does_not_exist_elsewhere(visitor):
    a, b, public = visitor(sandbox=True), visitor(sandbox=True), visitor()
    book = {"isbn": "9780198526636", "title": "Mine", "author": "Me", "category": "fiction", "genre": "Horror", "price": 10}
    assert a.post("/api/owner/purchases", json={"book": book, "qty": 1, "unit_cost": 1}).status_code == 201
    assert a.get("/api/books/9780198526636").status_code == 200
    assert b.get("/api/books/9780198526636").status_code == 404
    assert public.get("/api/books/9780198526636").status_code == 404
    assert sell(b, "9780198526636").status_code == 404
    assert b.post("/api/owner/purchases", json={"isbn": "9780198526636", "qty": 1, "unit_cost": 1}).status_code == 404


def test_expired_sandbox_falls_back_to_the_public_shop(visitor, shop):
    client = visitor(sandbox=True)
    sell(client, ISBN[TITLE])
    shop.execute(text("UPDATE shops SET expires_at = now() - interval '1 second' WHERE token_hash IS NOT NULL"))
    shop.commit()
    assert client.get("/api/owner/summary").status_code == 401
    assert client.get("/api/sandbox").json()["active"] is False
    assert stock(client) == 5


def test_starting_again_replaces_the_old_copy_and_clears_expired_ones(visitor, shop):
    old = visitor(sandbox=True)
    shop.execute(text("UPDATE shops SET expires_at = now() - interval '1 second' WHERE token_hash IS NOT NULL"))
    shop.commit()
    client = visitor(sandbox=True)
    sell(client, ISBN[TITLE])
    assert client.post("/api/sandbox").status_code == 201
    assert stock(client) == 5
    assert shop.scalar(text("SELECT count(*) FROM shops")) == 2
    assert old.get("/api/owner/summary").status_code == 401


def test_ending_a_sandbox_deletes_it_but_never_the_public_shop(visitor, shop):
    client = visitor(sandbox=True)
    assert client.delete("/api/sandbox").status_code == 204
    assert client.delete("/api/sandbox").status_code == 204
    assert client.get("/api/sandbox").json()["active"] is False
    assert shop.scalar(text("SELECT count(*) FROM shops")) == 1


def test_only_a_hash_of_the_token_is_stored_and_the_cookie_is_locked_down(visitor, shop):
    response = visitor().post("/api/sandbox")
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "secure" in cookie and "samesite=lax" in cookie
    token = response.cookies["sandbox"]
    assert shop.scalar(text("SELECT count(*) FROM shops WHERE token_hash = :t"), {"t": token}) == 0


def test_sandbox_limit(visitor, monkeypatch):
    monkeypatch.setattr(shop_module, "MAX_SANDBOXES", 1)
    first = visitor(sandbox=True)
    assert visitor().post("/api/sandbox").status_code == 503
    assert first.post("/api/sandbox").status_code == 201  # replacing your own is fine
