import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

LOCAL_URL = "postgresql://attic:attic@127.0.0.1:5433/attic"


def database_url() -> str:
    url = os.environ.get("DATABASE_URL", LOCAL_URL)
    return "postgresql+psycopg://" + url.split("://", 1)[1]


# Serverless functions come and go, so pooling is left to the database host.
# Poolers in transaction mode cannot use prepared statements.
engine = create_engine(
    database_url(), poolclass=NullPool, connect_args={"prepare_threshold": None, "connect_timeout": 10}
)


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session
