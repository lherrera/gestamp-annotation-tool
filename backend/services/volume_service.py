"""Volume operations for image storage."""

import io
from functools import lru_cache

from backend.config import get_ws, VOLUME_PATH


def upload_image(filename: str, data: bytes) -> str:
    """Upload image bytes to UC Volume. Returns the volume path."""
    ws = get_ws()
    path = f"{VOLUME_PATH}/{filename}"
    ws.files.upload(path, io.BytesIO(data), overwrite=True)
    return path


def download_image(filename: str) -> bytes:
    """Download image from UC Volume."""
    return _cached_download(filename)


@lru_cache(maxsize=256)
def _cached_download(filename: str) -> bytes:
    ws = get_ws()
    path = f"{VOLUME_PATH}/{filename}"
    resp = ws.files.download(path)
    return resp.contents.read()


def list_images() -> list[str]:
    """List all files in the image volume."""
    ws = get_ws()
    entries = []
    for entry in ws.files.list_directory_contents(VOLUME_PATH):
        if entry.name and not entry.is_directory:
            entries.append(entry.name)
    return entries


def delete_image(filename: str) -> None:
    ws = get_ws()
    path = f"{VOLUME_PATH}/{filename}"
    ws.files.delete(path)
    _cached_download.cache_clear()
