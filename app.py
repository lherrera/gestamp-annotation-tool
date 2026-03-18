"""Gestamp Edscha Annotation Tool — FastAPI entry point."""

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.db import init_db, close_db
from backend.routers import images, annotations, classes, stats


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and tear down resources."""
    await init_db()
    yield
    await close_db()


app = FastAPI(title="Gestamp Annotation Tool", version="1.0.0", lifespan=lifespan)

# API routes
app.include_router(images.router)
app.include_router(annotations.router)
app.include_router(classes.router)
app.include_router(stats.router)

# Serve React frontend
frontend_dist = Path(__file__).parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=frontend_dist / "assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        """Serve React SPA — all non-API routes go to index.html."""
        file_path = frontend_dist / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")
