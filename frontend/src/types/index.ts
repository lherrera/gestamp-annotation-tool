export interface ImageRecord {
  image_id: string;
  filename: string;
  volume_path: string;
  width: number;
  height: number;
  upload_date: string;
  source: string;
  status: 'pending' | 'in_progress' | 'annotated' | 'reviewed';
}

export interface Annotation {
  annotation_id: string;
  image_id: string;
  annotator: string;
  defect_class: string;
  annotation_type: 'bbox' | 'polygon';
  coordinates: BBoxCoords | PolygonCoords;
  confidence: number | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface BBoxCoords {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PolygonCoords {
  points: [number, number][];
}

export interface DefectClass {
  class_id: string;
  class_name: string;
  color: string;
  description: string;
  sort_order: number;
}

export interface StatsOverview {
  total_images: number;
  pending: number;
  in_progress: number;
  annotated: number;
  reviewed: number;
  total_annotations: number;
  per_class: { defect_class: string; count: string }[];
}

export type DrawingTool = 'select' | 'bbox' | 'polygon';
