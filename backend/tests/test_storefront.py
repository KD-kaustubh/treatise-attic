from urllib.parse import quote

import pytest

from conftest import ISBN


def titles(client, **params):
    response = client.get("/api/books", params=params)
    assert response.status_code == 200, response.text
    return {b["title"] for b in response.json()["books"]}


def test_lists_every_book_including_sold_out(visitor):
    assert titles(visitor()) == {"Harry's Book", "The Last Copy", "100% Maths", "गोदान"}


@pytest.mark.parametrize(
    ("q", "found"),
    [
        ("Harry's", {"Harry's Book"}),
        ("narayan", {"The Last Copy"}),
        ("978-0-306-40615-7", {"Harry's Book"}),
        ("0-306-40615-2", {"Harry's Book"}),
        ("गोदान", {"गोदान"}),
        ("%", {"100% Maths"}),
        ("_", set()),
        ("\\", set()),
        ("\x00", set()),
        ('"; DROP TABLE books; --', set()),
    ],
)
def test_search(visitor, q, found):
    assert titles(visitor(), q=q) == found


def test_blank_search_is_no_search(visitor):
    assert len(titles(visitor(), q="  ")) == 4


def test_filters(visitor):
    client = visitor()
    assert titles(client, genre="cLaSsIc") == {"The Last Copy", "गोदान"}
    assert titles(client, category="non-fiction") == {"100% Maths"}
    assert titles(client, genre="Western") == set()
    assert titles(client, genre="Classic", q="last") == {"The Last Copy"}


def test_every_listed_genre_and_author_finds_a_book(visitor):
    client = visitor()
    menu = client.get("/api/books").json()
    assert menu["genres"] and menu["authors"]
    for genre in menu["genres"]:
        assert len(titles(client, genre=genre["name"])) == genre["count"] > 0
    for author in menu["authors"]:
        assert titles(client, author=author)


def test_sort_by_price(visitor):
    books = visitor().get("/api/books", params={"sort": "price_low"}).json()["books"]
    assert [b["price"] for b in books] == [100, 200, 250, 300]


def test_unknown_sort_is_rejected(visitor):
    assert visitor().get("/api/books", params={"sort": "id; DROP"}).status_code == 422


def test_one_book(visitor):
    book = visitor().get(f"/api/books/{ISBN['The Last Copy']}").json()
    assert (book["author"], book["price"], book["stock"]) == ("R.K. Narayan", 250, 1)


@pytest.mark.parametrize("isbn", ["9780198526636", "123", "a\x00", "%"])
def test_missing_book(visitor, isbn):
    assert visitor().get(f"/api/books/{quote(isbn)}").status_code == 404
