import asyncio
import sys
from pathlib import Path

import asyncpg

# Ensure backend root is on sys.path when invoked directly
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.services.seed import ensure_tables_exist, seed_database


async def create_database_if_missing() -> None:
    conn = await asyncpg.connect(
        host=settings.postgres_host,
        port=settings.postgres_port,
        user=settings.postgres_user,
        password=settings.postgres_password,
        database="postgres",
    )
    try:
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", settings.postgres_db
        )
        if not exists:
            safe_db_name = settings.postgres_db.replace('"', '""')
            await conn.execute(f'CREATE DATABASE "{safe_db_name}"')
            print(f"Created PostgreSQL database '{settings.postgres_db}' on port {settings.postgres_port}.")
        else:
            print(f"PostgreSQL database '{settings.postgres_db}' already exists on port {settings.postgres_port}.")
    finally:
        await conn.close()


async def main() -> None:
    await create_database_if_missing()
    await ensure_tables_exist()
    async with AsyncSessionLocal() as db:
        await seed_database(db)
    print("Database schema and initial seed data verified.")


if __name__ == "__main__":
    asyncio.run(main())
