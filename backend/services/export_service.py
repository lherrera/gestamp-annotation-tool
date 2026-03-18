"""COCO JSON export for annotations."""

import json
from datetime import datetime

from backend.db import execute_as_dicts
from backend.config import CATALOG, SCHEMA


async def export_coco() -> dict:
    """Export all annotations in COCO JSON format."""
    images = await execute_as_dicts(
        f"SELECT image_id, filename, width, height FROM {CATALOG}.{SCHEMA}.images WHERE status IN ('annotated', 'reviewed')"
    )
    annotations = await execute_as_dicts(
        f"SELECT annotation_id, image_id, defect_class, annotation_type, coordinates FROM {CATALOG}.{SCHEMA}.annotations"
    )
    classes = await execute_as_dicts(
        f"SELECT class_id, class_name FROM {CATALOG}.{SCHEMA}.defect_classes ORDER BY sort_order"
    )

    # Build category mapping
    categories = []
    cat_name_to_id = {}
    for i, cls in enumerate(classes):
        cat_id = i + 1
        categories.append({"id": cat_id, "name": cls["class_name"], "supercategory": "defect"})
        cat_name_to_id[cls["class_name"]] = cat_id

    # Build image mapping
    image_id_to_idx = {}
    coco_images = []
    for i, img in enumerate(images):
        idx = i + 1
        image_id_to_idx[img["image_id"]] = idx
        coco_images.append({
            "id": idx,
            "file_name": img["filename"],
            "width": int(img["width"]) if img["width"] else 200,
            "height": int(img["height"]) if img["height"] else 200,
        })

    # Build annotations
    coco_annotations = []
    for i, ann in enumerate(annotations):
        img_idx = image_id_to_idx.get(ann["image_id"])
        if not img_idx:
            continue
        cat_id = cat_name_to_id.get(ann["defect_class"], 1)
        coords = json.loads(ann["coordinates"]) if ann["coordinates"] else {}

        coco_ann = {
            "id": i + 1,
            "image_id": img_idx,
            "category_id": cat_id,
            "iscrowd": 0,
        }

        if ann["annotation_type"] == "bbox":
            x, y = float(coords.get("x", 0)), float(coords.get("y", 0))
            w, h = float(coords.get("width", 0)), float(coords.get("height", 0))
            coco_ann["bbox"] = [x, y, w, h]
            coco_ann["area"] = w * h
            coco_ann["segmentation"] = []
        elif ann["annotation_type"] == "polygon":
            points = coords.get("points", [])
            flat = [coord for pt in points for coord in pt]
            coco_ann["segmentation"] = [flat]
            if points:
                xs = [p[0] for p in points]
                ys = [p[1] for p in points]
                x_min, y_min = min(xs), min(ys)
                w, h = max(xs) - x_min, max(ys) - y_min
                coco_ann["bbox"] = [x_min, y_min, w, h]
                coco_ann["area"] = w * h
            else:
                coco_ann["bbox"] = [0, 0, 0, 0]
                coco_ann["area"] = 0

        coco_annotations.append(coco_ann)

    return {
        "info": {
            "description": "Gestamp Edscha Defect Detection Dataset",
            "version": "1.0",
            "year": datetime.now().year,
            "date_created": datetime.now().isoformat(),
        },
        "images": coco_images,
        "annotations": coco_annotations,
        "categories": categories,
    }
