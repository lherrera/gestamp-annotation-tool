"""Annotation CRUD endpoints."""

import json
import uuid
from datetime import datetime

from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.db import execute, execute_one, execute_as_dicts
from backend.config import CATALOG, SCHEMA
from backend.services.export_service import export_coco

router = APIRouter(prefix="/api/annotations", tags=["annotations"])

TABLE = f"{CATALOG}.{SCHEMA}.annotations"


class AnnotationCreate(BaseModel):
    image_id: str
    defect_class: str
    annotation_type: str  # bbox or polygon
    coordinates: dict
    confidence: float | None = None


class AnnotationUpdate(BaseModel):
    defect_class: str | None = None
    coordinates: dict | None = None
    confidence: float | None = None
    is_verified: bool | None = None


@router.get("")
async def list_annotations(image_id: str = Query(...)):
    rows = await execute_as_dicts(
        f"SELECT * FROM {TABLE} WHERE image_id = '{image_id}' ORDER BY created_at"
    )
    # Parse coordinates JSON string back to dict
    for row in rows:
        if row.get("coordinates"):
            try:
                row["coordinates"] = json.loads(row["coordinates"])
            except (json.JSONDecodeError, TypeError):
                pass
    return rows


@router.post("")
async def create_annotation(body: AnnotationCreate):
    annotation_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    coords_json = json.dumps(body.coordinates).replace("'", "\\'")
    confidence = body.confidence if body.confidence is not None else "NULL"
    conf_val = f"{confidence}" if confidence != "NULL" else "NULL"

    await execute(
        f"""INSERT INTO {TABLE} VALUES (
            '{annotation_id}', '{body.image_id}', 'user',
            '{body.defect_class}', '{body.annotation_type}',
            '{coords_json}', {conf_val}, false,
            '{now}', '{now}'
        )"""
    )

    # Auto-update image status to in_progress
    await execute(
        f"UPDATE {CATALOG}.{SCHEMA}.images SET status = 'in_progress' "
        f"WHERE image_id = '{body.image_id}' AND status = 'pending'"
    )

    return {"annotation_id": annotation_id}


@router.put("/{annotation_id}")
async def update_annotation(annotation_id: str, body: AnnotationUpdate):
    sets = []
    if body.defect_class is not None:
        sets.append(f"defect_class = '{body.defect_class}'")
    if body.coordinates is not None:
        coords_json = json.dumps(body.coordinates).replace("'", "\\'")
        sets.append(f"coordinates = '{coords_json}'")
    if body.confidence is not None:
        sets.append(f"confidence = {body.confidence}")
    if body.is_verified is not None:
        sets.append(f"is_verified = {str(body.is_verified).lower()}")

    sets.append(f"updated_at = '{datetime.utcnow().isoformat()}'")

    if not sets:
        raise HTTPException(400, "No fields to update")

    await execute(
        f"UPDATE {TABLE} SET {', '.join(sets)} WHERE annotation_id = '{annotation_id}'"
    )
    return {"ok": True}


@router.delete("/{annotation_id}")
async def delete_annotation(annotation_id: str):
    await execute(f"DELETE FROM {TABLE} WHERE annotation_id = '{annotation_id}'")
    return {"ok": True}


@router.post("/export")
async def export_coco_json():
    coco = await export_coco()
    return JSONResponse(content=coco)
