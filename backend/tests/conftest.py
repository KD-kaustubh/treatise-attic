import os

import psycopg
import pytest

ADMIN_URL = os.environ.get("TEST_ADMIN_URL", "postgresql://attic:attic@127.0.0.1:5433/attic")
TEST_URL = ADMIN_URL.rsplit("/", 1)[0] + "/attic_test"
os.environ["DATABASE_URL"] = TEST_URL  # before anything imports db

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from db import engine  # noqa: E402
from main import app  # noqa: E402
from seed import seed  # noqa: E402

BOOKS = [
    # title, author, category, genre, price, stock, isbn
    ("Harry's Book", "J. O'Brien", "fiction", "Fantasy", 100, 5, "9780306406157"),
    ("The Last Copy", "R.K. Narayan", "fiction", "Classic", 250, 1, "9780804429573"),
    ("100% Maths", "A. Teacher", "non-fiction", "Maths", 300, 9, "9780140449136"),
    ("गोदान", "Premchand", "fiction", "Classic", 200, 0, "9780141439518"),
]


@pytest.fixture(scope="session", autouse=True)
def database():
    with psycopg.connect(ADMIN_URL, autocommit=True) as admin:
        admin.execute("DROP DATABASE IF EXISTS attic_test WITH (FORCE)")
        admin.execute("CREATE DATABASE attic_test")
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture
def session():
    with Session(engine) as s:
        s.execute(text("TRUNCATE shops CASCADE"))
        s.commit()
        yield s


@pytest.fixture
def shop(session):
    """A small public shop with one sale and one purchase in its history."""
    keys = ("title", "author", "category", "genre", "price", "stock", "isbn")
    books = [dict(zip(keys, b)) | {"year": 2000, "pages": 200, "bestseller": False} for b in BOOKS]
    movements = [
        {"isbn": "9780306406157", "kind": "purchase", "qty": 7, "unit_price": 60, "days_ago": 5},
        {"isbn": "9780306406157", "kind": "sale", "qty": 2, "unit_price": 100, "days_ago": 3},
    ]
    seed(session, books, movements)
    return session


@pytest.fixture
def visitor(shop):
    """Makes separate browsers: each has its own cookies."""

    def make(sandbox=False):
        client = TestClient(app, base_url="https://testserver")
        if sandbox:
            assert client.post("/api/sandbox").status_code == 201
        return client

    return make



ISBN = {b[0]: b[6] for b in BOOKS}
