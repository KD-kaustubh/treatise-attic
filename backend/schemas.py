from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator

from isbn import normalise_isbn

Category = Literal["fiction", "non-fiction"]
Sort = Literal["genre", "title", "author", "price_low", "price_high", "year"]

Isbn = Annotated[str, Field(max_length=30), AfterValidator(normalise_isbn)]
Qty = Annotated[int, Field(ge=1, le=1000)]
Rupees = Annotated[int, Field(ge=1, le=100_000)]


def _line(max_length: int):
    """One line of text: trimmed, not empty, no control characters."""
    return StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length, pattern=r"^[^\x00-\x1f\x7f]+$")


class NewBook(BaseModel):
    isbn: Isbn
    title: Annotated[str, _line(200)]
    author: Annotated[str, _line(120)]
    category: Category
    genre: Annotated[str, _line(60)]
    year: Annotated[int, Field(ge=1, le=2100)] | None = None
    pages: Annotated[int, Field(ge=1, le=10_000)] | None = None
    price: Rupees
    bestseller: bool = False


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    isbn: str
    title: str
    author: str
    category: Category
    genre: str
    year: int | None
    pages: int | None
    price: int
    bestseller: bool
    stock: int


class GenreOut(BaseModel):
    name: str
    category: Category
    count: int


class Listing(BaseModel):
    books: list[BookOut]
    genres: list[GenreOut]
    authors: list[str]


class SaleIn(BaseModel):
    isbn: Isbn
    qty: Qty


class PurchaseIn(BaseModel):
    """Either more copies of a known book, or the first copies of a new one."""

    isbn: Isbn | None = None
    book: NewBook | None = None
    qty: Qty
    unit_cost: Rupees

    @model_validator(mode="after")
    def one_or_the_other(self):
        if (self.isbn is None) == (self.book is None):
            raise ValueError("Send either an ISBN to restock or a new book.")
        return self


class MovementOut(BaseModel):
    id: int
    kind: Literal["sale", "purchase"]
    qty: int
    unit_price: int
    created_at: datetime
    isbn: str
    title: str
    author: str


class Ledger(BaseModel):
    movements: list[MovementOut]
    more: bool


class Day(BaseModel):
    date: date
    revenue: int
    units: int


class Summary(BaseModel):
    days: list[Day]
    revenue: int
    units: int
    titles: int
    copies: int
    low_stock: list[BookOut]


class SandboxStatus(BaseModel):
    active: bool
    expires_at: datetime | None = None
