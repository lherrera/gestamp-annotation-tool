"""Create catalog, schema, volume, and Delta tables for the annotation tool."""

from databricks.sdk import WorkspaceClient

CATALOG = "main"
SCHEMA = "gestamp_defect_detection"
VOLUME = "raw_images"


def main():
    ws = WorkspaceClient(profile="fe-sandbox")

    # Find a warehouse
    wh_id = None
    for wh in ws.warehouses.list():
        if wh.state and wh.state.value == "RUNNING":
            wh_id = wh.id
            break
    if not wh_id:
        for wh in ws.warehouses.list():
            wh_id = wh.id
            break
    if not wh_id:
        raise RuntimeError("No SQL warehouse found")

    def run_sql(statement: str):
        from databricks.sdk.service.sql import StatementState
        resp = ws.statement_execution.execute_statement(
            warehouse_id=wh_id,
            statement=statement,
            wait_timeout="50s",
        )
        if resp.status.state == StatementState.FAILED:
            raise RuntimeError(f"SQL failed: {resp.status.error.message}")
        print(f"  OK: {statement[:80]}...")

    print("Creating schema, volume, tables...")
    run_sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
    run_sql(f"CREATE VOLUME IF NOT EXISTS {CATALOG}.{SCHEMA}.{VOLUME}")

    print("Creating tables...")
    run_sql(f"""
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
    run_sql(f"""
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
    run_sql(f"""
        CREATE TABLE IF NOT EXISTS {CATALOG}.{SCHEMA}.defect_classes (
            class_id STRING,
            class_name STRING,
            color STRING,
            description STRING,
            sort_order INT
        )
    """)

    print("Done! All tables created.")


if __name__ == "__main__":
    main()
