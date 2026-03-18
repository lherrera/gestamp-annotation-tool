"""Dashboard statistics endpoints."""

from fastapi import APIRouter

from backend.db import execute_one, execute_as_dicts
from backend.config import CATALOG, SCHEMA

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/overview")
async def overview():
    total = await execute_one(f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.images")
    pending = await execute_one(
        f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.images WHERE status = 'pending'"
    )
    in_progress = await execute_one(
        f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.images WHERE status = 'in_progress'"
    )
    annotated = await execute_one(
        f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.images WHERE status = 'annotated'"
    )
    reviewed = await execute_one(
        f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.images WHERE status = 'reviewed'"
    )
    total_annotations = await execute_one(
        f"SELECT COUNT(*) FROM {CATALOG}.{SCHEMA}.annotations"
    )

    per_class = await execute_as_dicts(
        f"""SELECT defect_class, COUNT(*) as count
            FROM {CATALOG}.{SCHEMA}.annotations
            GROUP BY defect_class ORDER BY count DESC"""
    )

    return {
        "total_images": int(total[0]) if total else 0,
        "pending": int(pending[0]) if pending else 0,
        "in_progress": int(in_progress[0]) if in_progress else 0,
        "annotated": int(annotated[0]) if annotated else 0,
        "reviewed": int(reviewed[0]) if reviewed else 0,
        "total_annotations": int(total_annotations[0]) if total_annotations else 0,
        "per_class": per_class,
    }
