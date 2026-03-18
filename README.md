# Gestamp Edscha - Image Annotation Tool for Defect Detection

A SuperAnnotate-inspired image annotation tool for labeling surface defects on stamped metal parts. Built for Gestamp's Edscha plant in Hengersberg, which produces hinge systems for car doors, hoods, and rear lids.

The tool stores raw images in **Unity Catalog Volumes** and annotation labels in **Delta tables**, ready for training defect-detection models on Databricks.

## Screenshots

| Dashboard | Image Gallery |
|-----------|---------------|
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![Gallery](docs/screenshots/02-gallery.png) |

| Annotation Editor | With Annotations |
|--------------------|-----------------|
| ![Editor](docs/screenshots/03-annotation-editor.png) | ![Annotated](docs/screenshots/07-final-with-annotation.png) |

## Features

- **Bounding Box & Polygon annotations** using Fabric.js canvas
- **6 defect classes**: crazing, inclusion, patches, pitted surface, rolled-in scale, scratches
- **Image gallery** with status filtering (pending / in progress / annotated / reviewed) and pagination
- **Dashboard** with KPI cards and defect class distribution chart
- **COCO JSON export** for direct integration with model training pipelines
- **Keyboard shortcuts**: `B` (bbox), `P` (polygon), `V` (select), arrow keys (navigate images), `Delete` (remove annotation), `Ctrl+Z` (undo)
- **Demo dataset**: NEU Surface Defect Database (1,800 images, 200x200px, 6 steel defect types)

## Architecture

```
FastAPI (Python)          React + TypeScript + Tailwind
┌─────────────────┐      ┌─────────────────────────────┐
│  /api/images     │◄────►│  ImageGallery.tsx            │
│  /api/annotations│◄────►│  AnnotationEditor.tsx        │
│  /api/stats      │◄────►│  Dashboard.tsx               │
│  /api/classes    │◄────►│  AnnotationCanvas (Fabric.js)│
└────────┬────────┘      └─────────────────────────────┘
         │
    ┌────▼────┐
    │Databricks│
    │ SDK      │
    ├──────────┤
    │ UC Volume│  ← raw images (JPG/PNG/BMP)
    │ Delta    │  ← images, annotations, defect_classes tables
    │ SQL WH   │  ← Statement Execution API
    └──────────┘
```

**Backend**: FastAPI + uvicorn, Databricks SDK for Volume file operations, Statement Execution API for Delta table queries.

**Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Fabric.js for canvas-based annotations.

**Auth**: `WorkspaceClient()` with auto-detection — uses Databricks App service principal when deployed, falls back to CLI profile locally.

## Data Model

**Catalog**: `main` | **Schema**: `gestamp_defect_detection` | **Volume**: `raw_images`

### Tables

| Table | Purpose |
|-------|---------|
| `images` | Image metadata: ID, filename, volume path, dimensions, status |
| `annotations` | Annotation records: bounding box/polygon coordinates as JSON, defect class, verified flag |
| `defect_classes` | Class definitions: name, hex color for UI rendering, display order |

## Project Structure

```
gestamp-annotation-tool/
├── app.yaml                        # Databricks App deployment config
├── requirements.txt                # Python dependencies
├── app.py                          # FastAPI entry point (lifespan, routers, SPA serving)
├── backend/
│   ├── config.py                   # WorkspaceClient singleton, catalog/schema constants
│   ├── db.py                       # Async SQL execution layer (Statement Execution API)
│   ├── routers/
│   │   ├── images.py               # Upload, list, serve images from Volume
│   │   ├── annotations.py          # CRUD annotations + COCO export
│   │   ├── classes.py              # Defect class management
│   │   └── stats.py                # Dashboard statistics
│   └── services/
│       ├── volume_service.py       # UC Volume file ops (upload/download with LRU cache)
│       └── export_service.py       # COCO JSON format export
├── frontend/
│   ├── package.json
│   ├── vite.config.ts              # Dev proxy /api -> localhost:8000
│   ├── src/
│   │   ├── App.tsx                 # Routes: /dashboard, /gallery, /annotate/:id
│   │   ├── types/index.ts          # TypeScript interfaces
│   │   ├── api/client.ts           # API client functions
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx       # KPI cards + defect class distribution
│   │   │   ├── ImageGallery.tsx    # Grid thumbnails with status badges
│   │   │   └── AnnotationEditor.tsx# Main annotation workspace
│   │   ├── components/
│   │   │   ├── Layout.tsx          # Navigation bar
│   │   │   ├── ToolBar.tsx         # Drawing tool selector
│   │   │   ├── ClassSelector.tsx   # Defect class dropdown
│   │   │   ├── AnnotationList.tsx  # Right panel annotation list
│   │   │   ├── ImageNav.tsx        # Prev/Next image navigation
│   │   │   └── canvas/
│   │   │       ├── AnnotationCanvas.tsx  # Fabric.js canvas wrapper
│   │   │       ├── BBoxTool.ts           # Rectangle drawing logic
│   │   │       ├── PolygonTool.ts        # Click-to-add-point polygon
│   │   │       └── CanvasRenderer.ts     # Renders saved annotations
│   │   └── hooks/
│   │       ├── useCanvas.ts        # Canvas tool activation + zoom
│   │       └── useAnnotations.ts   # CRUD annotation state
│   └── dist/                       # Production build output
└── setup/
    ├── create_tables.py            # Create schema, volume, Delta tables
    └── load_demo_data.py           # Download NEU dataset, upload to Volume
```

## Prerequisites

- **Python 3.10+** with pip
- **Node.js 18+** with npm
- **Databricks CLI** configured with a profile (default: `fe-sandbox`)
- Access to a Databricks workspace with:
  - Unity Catalog enabled
  - A SQL warehouse (serverless recommended)
  - Permission to create schemas, tables, and volumes in the `main` catalog

## Setup

### 1. Install dependencies

```bash
cd gestamp-annotation-tool

# Python
pip install -r requirements.txt

# Frontend
cd frontend && npm install && cd ..
```

### 2. Create Databricks resources

This creates the schema `main.gestamp_defect_detection`, a UC Volume `raw_images`, and three Delta tables (`images`, `annotations`, `defect_classes`).

```bash
python setup/create_tables.py
```

### 3. Load demo dataset

Downloads the [NEU Surface Defect Database](https://figshare.com/articles/dataset/NEU-CLS/28903550) (27 MB, 1,800 images), uploads all images to the UC Volume, and seeds the 6 defect classes with colors.

```bash
python setup/load_demo_data.py
```

This takes ~10 minutes (uploading 1,800 images individually to the Volume).

## Running Locally

### Option A: Development mode (hot reload)

Start the FastAPI backend and Vite dev server in two terminals:

```bash
# Terminal 1 — Backend (port 8000)
uvicorn app:app --reload

# Terminal 2 — Frontend with API proxy (port 3000)
cd frontend && npm run dev
```

Open http://localhost:3000

### Option B: Production mode

Build the frontend and serve everything from FastAPI:

```bash
# Build frontend
cd frontend && npm run build && cd ..

# Start server
uvicorn app:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000

## Deploying to Databricks

Build the frontend first, then deploy as a Databricks App:

```bash
cd frontend && npm run build && cd ..
databricks apps deploy gestamp-annotation-tool --source-code-path .
```

The `app.yaml` configures:
- SQL warehouse resource (`e5c900ff12e4aea0`) with `CAN_USE` permission
- Environment variables for catalog, schema, volume, and warehouse ID

## API Reference

### Images
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/images?page=1&status=pending` | List images with pagination + status filter |
| `GET` | `/api/images/{id}` | Get image metadata |
| `GET` | `/api/images/{id}/file` | Stream image binary from Volume (LRU cached) |
| `POST` | `/api/images/upload` | Multipart upload to Volume + Delta insert |
| `PATCH` | `/api/images/{id}/status` | Update annotation status |

### Annotations
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/annotations?image_id=xxx` | All annotations for an image |
| `POST` | `/api/annotations` | Create annotation (bbox or polygon) |
| `PUT` | `/api/annotations/{id}` | Update annotation |
| `DELETE` | `/api/annotations/{id}` | Delete annotation |
| `POST` | `/api/annotations/export` | Export all annotations as COCO JSON |

### Defect Classes
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/defect-classes` | List all defect classes |
| `POST` | `/api/defect-classes` | Create a new defect class |

### Stats
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/stats/overview` | Dashboard KPIs + per-class annotation counts |

## Configuration

All settings are configured via environment variables (set in `app.yaml` for deployment, or export locally):

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_CATALOG` | `main` | Unity Catalog catalog name |
| `APP_SCHEMA` | `gestamp_defect_detection` | Schema name |
| `APP_VOLUME_NAME` | `raw_images` | Volume name for image storage |
| `APP_WAREHOUSE_ID` | `e5c900ff12e4aea0` | SQL warehouse ID |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `B` | Bounding Box tool |
| `P` | Polygon tool |
| `V` | Select tool |
| `Arrow Left/Right` | Previous / Next image |
| `Delete` / `Backspace` | Remove selected annotation |
| `Ctrl+Z` / `Cmd+Z` | Undo last annotation |

## Technology Stack

| Layer | Technology |
|-------|------------|
| Backend | Python, FastAPI, uvicorn, Databricks SDK, Pillow |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Fabric.js |
| Storage | Unity Catalog Volumes (images), Delta tables (metadata + annotations) |
| Compute | Databricks SQL Warehouse (Statement Execution API) |
| Deployment | Databricks Apps |
