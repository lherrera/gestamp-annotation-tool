"""Download NEU Surface Defect Database and load into Databricks.

Downloads the dataset, uploads images to UC Volume, and registers metadata + defect classes.
"""

import io
import os
import uuid
import zipfile
import tempfile
from datetime import datetime
from pathlib import Path

import requests
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState

CATALOG = "main"
SCHEMA = "gestamp_defect_detection"
VOLUME = "raw_images"
VOLUME_PATH = f"/Volumes/{CATALOG}/{SCHEMA}/{VOLUME}"

NEU_URL = "https://ndownloader.figshare.com/files/54094775"

DEFECT_CLASSES = [
    {"name": "crazing", "color": "#FF6B6B", "description": "Crazing - fine network of cracks", "order": 1},
    {"name": "inclusion", "color": "#4ECDC4", "description": "Inclusion - foreign material embedded", "order": 2},
    {"name": "patches", "color": "#45B7D1", "description": "Patches - irregular surface patches", "order": 3},
    {"name": "pitted_surface", "color": "#96CEB4", "description": "Pitted surface - small pits/holes", "order": 4},
    {"name": "rolled-in_scale", "color": "#FFEAA7", "description": "Rolled-in scale - scale pressed into surface", "order": 5},
    {"name": "scratches", "color": "#DDA0DD", "description": "Scratches - linear surface damage", "order": 6},
]


def main():
    ws = WorkspaceClient(profile="fe-sandbox")

    # Find warehouse
    wh_id = None
    for wh in ws.warehouses.list():
        if wh.state and wh.state.value == "RUNNING":
            wh_id = wh.id
            break
    if not wh_id:
        for wh in ws.warehouses.list():
            wh_id = wh.id
            break

    def run_sql(statement: str):
        resp = ws.statement_execution.execute_statement(
            warehouse_id=wh_id, statement=statement,
            catalog=CATALOG, schema=SCHEMA, wait_timeout="50s",
        )
        if resp.status.state == StatementState.FAILED:
            raise RuntimeError(f"SQL failed: {resp.status.error.message}")

    # Step 1: Seed defect classes (clear first to avoid duplicates)
    print("Seeding defect classes...")
    run_sql("DELETE FROM defect_classes WHERE 1=1")
    run_sql("DELETE FROM images WHERE 1=1")
    for cls in DEFECT_CLASSES:
        class_id = str(uuid.uuid4())
        run_sql(
            f"INSERT INTO defect_classes VALUES ('{class_id}', '{cls['name']}', "
            f"'{cls['color']}', '{cls['description']}', {cls['order']})"
        )
    print(f"  Inserted {len(DEFECT_CLASSES)} defect classes")

    # Step 2: Download NEU dataset
    print(f"Downloading NEU dataset from {NEU_URL}...")
    resp = requests.get(NEU_URL, timeout=120)
    resp.raise_for_status()
    print(f"  Downloaded {len(resp.content) / 1024 / 1024:.1f} MB")

    # Step 3: Extract and upload images
    print("Extracting and uploading images to Volume...")
    with zipfile.ZipFile(io.BytesIO(resp.content)) as zf:
        image_files = [f for f in zf.namelist() if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))]
        print(f"  Found {len(image_files)} images")

        batch_values = []
        now = datetime.utcnow().isoformat()

        for i, img_path in enumerate(sorted(image_files)):
            img_data = zf.read(img_path)
            original_name = Path(img_path).name
            image_id = str(uuid.uuid4())
            filename = f"{image_id}_{original_name}"

            # Upload to volume
            volume_file_path = f"{VOLUME_PATH}/{filename}"
            ws.files.upload(volume_file_path, io.BytesIO(img_data), overwrite=True)

            # Determine defect class from directory name
            parts = Path(img_path).parts
            defect_class = parts[-2] if len(parts) > 1 else "unknown"

            batch_values.append(
                f"('{image_id}', '{filename}', '{volume_file_path}', "
                f"200, 200, '{now}', 'neu_dataset', 'pending')"
            )

            if (i + 1) % 100 == 0:
                print(f"  Uploaded {i + 1}/{len(image_files)} images...")

            # Insert in batches of 50
            if len(batch_values) >= 50:
                values_str = ", ".join(batch_values)
                run_sql(f"INSERT INTO images VALUES {values_str}")
                batch_values = []

        # Insert remaining
        if batch_values:
            values_str = ", ".join(batch_values)
            run_sql(f"INSERT INTO images VALUES {values_str}")

    print(f"Done! Uploaded {len(image_files)} images to {VOLUME_PATH}")


if __name__ == "__main__":
    main()
