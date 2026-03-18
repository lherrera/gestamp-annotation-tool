"""Defect class management endpoints."""

import uuid

from fastapi import APIRouter
from pydantic import BaseModel

from backend.db import execute, execute_as_dicts
from backend.config import CATALOG, SCHEMA

router = APIRouter(prefix="/api/defect-classes", tags=["defect-classes"])

TABLE = f"{CATALOG}.{SCHEMA}.defect_classes"


class DefectClassCreate(BaseModel):
    class_name: str
    color: str
    description: str = ""
    sort_order: int = 0


@router.get("")
async def list_classes():
    return await execute_as_dicts(f"SELECT * FROM {TABLE} ORDER BY sort_order")


@router.post("")
async def create_class(body: DefectClassCreate):
    class_id = str(uuid.uuid4())
    await execute(
        f"""INSERT INTO {TABLE} VALUES (
            '{class_id}', '{body.class_name}', '{body.color}',
            '{body.description}', {body.sort_order}
        )"""
    )
    return {"class_id": class_id}
