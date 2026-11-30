from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
import os

# DATABASE_URL wins if set. Otherwise use local SQLite: ./data/app.db in
# development, or /tmp on Vercel, where the deployment filesystem is read-only
# (note: /tmp is ephemeral there, so data does not persist between instances).
DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    data_dir = "/tmp/wealthwise" if os.environ.get("VERCEL") else "./data"
    os.makedirs(data_dir, exist_ok=True)
    DATABASE_URL = f"sqlite:///{data_dir}/app.db"

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
