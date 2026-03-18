"""Image management endpoints."""

import uuid
from datetime import datetime
from io import BytesIO

from fastapi import APIRouter, UploadFile, File, Query, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from PIL import Image

from backend.db import execute, execute_one, execute_as_dicts
from backend.config import CATALOG, SCHEMA
from backend.services.volume_service import upload_image, download_image

router = APIRouter(prefix="/api/images", tags=["images"])

TABLE = f"{CATALOG}.{SCHEMA}.images"


class StatusUpdate(BaseModel):
    status: str


@router.get("")
async def list_images(
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
):
    offset = (page - 1) * page_size
    where = f"WHERE status = '{status}'" if status else ""

    count_row = await execute_one(f"SELECT COUNT(*) FROM {TABLE} {where}")
    total = int(count_row[0]) if count_row else 0

    rows = await execute_as_dicts(
        f"SELECT * FROM {TABLE} {where} ORDER BY upload_date DESC LIMIT {page_size} OFFSET {offset}"
    )
    return {"items": rows, "total": total, "page": page, "page_size": page_size}


@router.get("/{image_id}")
async def get_image(image_id: str):
    row = await execute_as_dicts(
        f"SELECT * FROM {TABLE} WHERE image_id = '{image_id}'"
    )
    if not row:
        raise HTTPException(404, "Image not found")
    return row[0]


@router.get("/{image_id}/file")
async def serve_image_file(image_id: str):
    row = await execute_one(
        f"SELECT filename FROM {TABLE} WHERE image_id = '{image_id}'"
    )
    if not row:
        raise HTTPException(404, "Image not found")

    filename = row[0]
    data = download_image(filename)

    content_type = "image/jpeg"
    if filename.lower().endswith(".png"):
        content_type = "image/png"
    elif filename.lower().endswith(".bmp"):
        content_type = "image/bmp"

    return Response(content=data, media_type=content_type)


@router.post("/upload")
async def upload(file: UploadFile = File(...), source: str = Query("production_upload")):
    data = await file.read()

    # Get dimensions
    try:
        img = Image.open(BytesIO(data))
        width, height = img.size
    except Exception:
        width, height = 0, 0

    image_id = str(uuid.uuid4())
    filename = f"{image_id}_{file.filename}"
    volume_path = upload_image(filename, data)

    now = datetime.utcnow().isoformat()
    await execute(
        f"""INSERT INTO {TABLE} VALUES (
            '{image_id}', '{filename}', '{volume_path}',
            {width}, {height}, '{now}', '{source}', 'pending'
        )"""
    )
    return {"image_id": image_id, "filename": filename}


@router.patch("/{image_id}/status")
async def update_status(image_id: str, body: StatusUpdate):
    valid = {"pending", "in_progress", "annotated", "reviewed"}
    if body.status not in valid:
        raise HTTPException(400, f"Invalid status. Must be one of: {valid}")

    await execute(
        f"UPDATE {TABLE} SET status = '{body.status}' WHERE image_id = '{image_id}'"
    )
    return {"ok": True}
