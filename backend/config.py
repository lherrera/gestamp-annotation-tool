"""App configuration and Databricks auth."""

import os
from databricks.sdk import WorkspaceClient


CATALOG = os.environ.get("APP_CATALOG", "main")
SCHEMA = os.environ.get("APP_SCHEMA", "gestamp_defect_detection")
VOLUME_NAME = os.environ.get("APP_VOLUME_NAME", "raw_images")
VOLUME_PATH = f"/Volumes/{CATALOG}/{SCHEMA}/{VOLUME_NAME}"

_ws_client = None
_warehouse_id = None


def get_ws() -> WorkspaceClient:
    global _ws_client
    if _ws_client is None:
        if os.environ.get("DATABRICKS_APP_NAME"):
            _ws_client = WorkspaceClient()
        else:
            _ws_client = WorkspaceClient(profile="fe-sandbox")
    return _ws_client


def get_warehouse_id() -> str:
    """Get SQL warehouse ID from env or by discovering a serverless warehouse."""
    global _warehouse_id
    if _warehouse_id:
        return _warehouse_id

    wh_id = os.environ.get("DATABRICKS_WAREHOUSE_ID") or os.environ.get("APP_WAREHOUSE_ID")
    if wh_id:
        _warehouse_id = wh_id
        return _warehouse_id

    ws = get_ws()
    for wh in ws.warehouses.list():
        if wh.state and wh.state.value == "RUNNING":
            _warehouse_id = wh.id
            print(f"[gestamp] Using warehouse: {wh.name} ({wh.id})")
            return _warehouse_id

    for wh in ws.warehouses.list():
        _warehouse_id = wh.id
        print(f"[gestamp] Using warehouse: {wh.name} ({wh.id})")
        return _warehouse_id

    raise RuntimeError("No SQL warehouse found")
