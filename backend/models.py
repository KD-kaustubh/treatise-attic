import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, UniqueConstraint, func, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Shop(Base):
    """The public shop has no token. Every other shop is one visitor's sandbox."""

    __tablename__ = "shops"
    __table_args__ = (
        # At most one public shop.
        Index("one_public_shop", text("(token_hash IS NULL)"), unique=True, postgresql_where=text("token_hash IS NULL")),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    token_hash: Mapped[str | None] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)


class Book(Base):
    __tablename__ = "books"
    __table_args__ = (
        UniqueConstraint("shop_id", "isbn", name="books_shop_isbn"),
        CheckConstraint("stock >= 0", name="books_stock_not_negative"),
        CheckConstraint("price > 0", name="books_price_positive"),
        CheckConstraint("category IN ('fiction', 'non-fiction')", name="books_category"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    shop_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("shops.id", ondelete="CASCADE"))
    isbn: Mapped[str]
    title: Mapped[str]
    author: Mapped[str]
    category: Mapped[str]
    genre: Mapped[str]
    year: Mapped[int | None]
    pages: Mapped[int | None]
    price: Mapped[int]
    bestseller: Mapped[bool] = mapped_column(default=False)
    stock: Mapped[int]


class Movement(Base):
    __tablename__ = "movements"
    __table_args__ = (
        CheckConstraint("qty > 0", name="movements_qty_positive"),
        CheckConstraint("kind IN ('sale', 'purchase')", name="movements_kind"),
        Index("movements_shop_created", "shop_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    shop_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("shops.id", ondelete="CASCADE"))
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str]
    qty: Mapped[int]
    unit_price: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
