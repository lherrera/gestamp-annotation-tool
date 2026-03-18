"""Database layer using Delta tables via SQL Warehouse."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from functools import partial

from databricks.sdk.service.sql import StatementState

from backend.config import get_ws, get_warehouse_id, CATALOG, SCHEMA

_executor = ThreadPoolExecutor(max_workers=4)
_initialized = False


def _run_sql(statement: str) -> list[list]:
    """Execute SQL via Statement Execution API and return rows."""
    ws = get_ws()
    wh_id = get_warehouse_id()

    resp = ws.statement_execution.execute_statement(
        warehouse_id=wh_id,
        statement=statement,
        catalog=CATALOG,
        schema=SCHEMA,
        wait_timeout="50s",
    )

    if resp.status.state == StatementState.FAILED:
        raise RuntimeError(f"SQL failed: {resp.status.error.message if resp.status.error else 'unknown'}")

    if resp.manifest and resp.result and resp.result.data_array:
        return resp.result.data_array
    return []


def _run_sql_columns(statement: str) -> tuple[list[str], list[list]]:
    """Execute SQL and return (column_names, rows)."""
    ws = get_ws()
    wh_id = get_warehouse_id()

    resp = ws.statement_execution.execute_statement(
        warehouse_id=wh_id,
        statement=statement,
        catalog=CATALOG,
        schema=SCHEMA,
        wait_timeout="50s",
    )

    if resp.status.state == StatementState.FAILED:
        raise RuntimeError(f"SQL failed: {resp.status.error.message if resp.status.error else 'unknown'}")

    columns = [col.name for col in resp.manifest.schema.columns] if resp.manifest else []
    rows = resp.result.data_array if resp.result and resp.result.data_array else []
    return columns, rows


def _run_sql_returning_one(statement: str) -> list | None:
    rows = _run_sql(statement)
    return rows[0] if rows else None


async def execute(statement: str) -> list[list]:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(_executor, partial(_run_sql, statement))


async def execute_one(statement: str) -> list | None:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(_executor, partial(_run_sql_returning_one, statement))


async def execute_with_columns(statement: str) -> tuple[list[str], list[list]]:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(_executor, partial(_run_sql_columns, statement))


async def execute_as_dicts(statement: str) -> list[dict]:
    """Execute SQL and return rows as list of dicts."""
    columns, rows = await execute_with_columns(statement)
    return [dict(zip(columns, row)) for row in rows]


async def init_db():
    await _try_init()


async def _try_init():
    global _initialized
    if _initialized:
        return True

    try:
        await execute(f"""
            CREATE TABLE IF NOT EXISTS {CATALOG}.{SCHEMA}.images (
                image_id STRING,
                filename STRING,
                volume_path STRING,
                width INT,
                height INT,
                upload_date TIMESTAMP,
                source STRING,
                status STRING
            )
        """)
        await execute(f"""
            CREATE TABLE IF NOT EXISTS {CATALOG}.{SCHEMA}.annotations (
                annotation_id STRING,
                image_id STRING,
                annotator STRING,
                defect_class STRING,
                annotation_type STRING,
                coordinates STRING,
                confidence FLOAT,
                is_verified BOOLEAN,
                created_at TIMESTAMP,
                updated_at TIMESTAMP
            )
        """)
        await execute(f"""
            CREATE TABLE IF NOT EXISTS {CATALOG}.{SCHEMA}.defect_classes (
                class_id STRING,
                class_name STRING,
                color STRING,
                description STRING,
                sort_order INT
            )
        """)
        _initialized = True
        print(f"[gestamp] Delta tables initialized in {CATALOG}.{SCHEMA}")
        return True
    except Exception as e:
        print(f"[gestamp] DB init failed: {e}")
        return False


async def close_db():
    _executor.shutdown(wait=False)
