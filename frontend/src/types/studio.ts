export type NavSection =
  | 'dashboard'
  | 'restoration'
  | 'sketch'
  | 'comparison'
  | 'model'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type ActiveCanvasTab = 'original' | 'degraded' | 'restored';

export interface ImageAsset {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes?: number;
  name: string;
  mimeType?: string;
}

export interface DegradationSettings {
  blur: number; // 0 - 100
  noise: number; // 0 - 100
}

export interface AdjustmentSettings {
  brightness: number; // 50 - 150 (100 = default)
  contrast: number; // 50 - 150 (100 = default)
  saturation: number; // 0 - 200 (100 = default)
  sharpness: number; // 0 - 100 (0 = default)
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  model_file: string;
  input_shape: Array<number | null>;
  color_mode: string;
  error?: string | null;
}

export interface ModelLayerInfo {
  name: string;
  type: string;
  output_shape: Array<number | null> | null;
  params: number;
  activation?: string | null;
  filters?: number | null;
  kernel_size?: number[] | null;
}

export interface ModelInfo {
  name: string;
  model_loaded: boolean;
  model_file: string;
  load_error?: string | null;
  architecture: string;
  framework: string;
  input_shape: Array<number | null>;
  output_shape: Array<number | null>;
  color_mode: string;
  total_params: number;
  training_details: {
    dataset: string;
    noise_model: string;
    optimizer: string;
    loss: string;
    epochs: number;
    batch_size: number;
  };
  preprocessing: string;
  postprocessing: string;
  limitations: string[];
  layers: ModelLayerInfo[];
}

export interface DegradeResponse {
  image: string;
  width: number;
  height: number;
  blur: number;
  noise: number;
  processing_time_ms: number;
}

export interface RestoreResponse {
  image: string;
  width: number;
  height: number;
  original_width: number;
  original_height: number;
  model_input_size: [number, number];
  color_mode: string;
  inference_time_ms: number;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export type DrawingTool =
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'arrow'
  | 'text'
  | 'pan';

export interface SketchShape {
  id: string;
  tool: Exclude<DrawingTool, 'pan'>;
  color: string;
  strokeWidth: number;
  opacity: number;
  points?: number[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radiusX?: number;
  radiusY?: number;
  text?: string;
  fontSize?: number;
}
