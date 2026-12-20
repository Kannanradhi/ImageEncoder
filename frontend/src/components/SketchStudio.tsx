import type Konva from 'konva';
import {
  ArrowUpRight,
  Circle,
  Download,
  Eraser,
  Hand,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minus,
  Paintbrush,
  Pencil,
  Redo2,
  Save,
  Square,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  Arrow,
  Ellipse,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
} from 'react-konva';
import type { DrawingTool, ImageAsset, SketchShape } from '../types/studio';
import { downloadDataUrl } from '../utils/imageUtils';
import { ConfirmDialog } from './ConfirmDialog';

interface SketchStudioProps {
  originalImage: ImageAsset | null;
  savedSketchUrl: string | null;
  onSaveSketch: (dataUrl: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const COLOR_SWATCHES = [
  '#3b82f6',
  '#8b5cf6',
  '#ef4444',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#ffffff',
  '#0f172a',
];

const DEFAULT_CANVAS_W = 900;
const DEFAULT_CANVAS_H = 600;

export function SketchStudio({
  originalImage,
  savedSketchUrl,
  onSaveSketch,
  onNotify,
}: SketchStudioProps) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const drawingLayerRef = useRef<Konva.Layer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<DrawingTool>('brush');
  const [color, setColor] = useState('#3b82f6');
  const [brushSize, setBrushSize] = useState(6);
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [eraserSize, setEraserSize] = useState(18);
  const [opacity, setOpacity] = useState(100);
  const [useBackgroundImage, setUseBackgroundImage] = useState(true);
  const [transparentOverlay, setTransparentOverlay] = useState(false);

  const [bgImgEl, setBgImgEl] = useState<HTMLImageElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({
    width: DEFAULT_CANVAS_W,
    height: DEFAULT_CANVAS_H,
  });

  const [shapes, setShapes] = useState<SketchShape[]>([]);
  const [history, setHistory] = useState<SketchShape[][]>([[]]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const isDrawingRef = useRef(false);

  const [zoom, setZoom] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Text annotation prompt state
  const [pendingTextPos, setPendingTextPos] = useState<{ x: number; y: number } | null>(null);
  const [textInputValue, setTextInputValue] = useState('');

  // Load uploaded image as Konva background image
  useEffect(() => {
    if (!originalImage) {
      setBgImgEl(null);
      setCanvasSize({ width: DEFAULT_CANVAS_W, height: DEFAULT_CANVAS_H });
      return;
    }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBgImgEl(img);
      // Fit within max 1200x800 while preserving aspect ratio
      const maxW = 1100;
      const maxH = 750;
      const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
      setCanvasSize({
        width: Math.max(200, Math.round(img.naturalWidth * scale)),
        height: Math.max(200, Math.round(img.naturalHeight * scale)),
      });
    };
    img.src = originalImage.dataUrl;
  }, [originalImage]);

  const commitHistory = (nextShapes: SketchShape[]) => {
    const trimmed = history.slice(0, historyIdx + 1);
    const updated = [...trimmed, nextShapes];
    setHistory(updated);
    setHistoryIdx(updated.length - 1);
  };

  const canUndo = historyIdx > 0;
  const canRedo = historyIdx < history.length - 1;

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setShapes(history[nextIdx]);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setShapes(history[nextIdx]);
  };

  const getPointerPos = () => {
    const stage = stageRef.current;
    if (!stage) return null;
    const pos = stage.getPointerPosition();
    if (!pos) return null;
    return {
      x: (pos.x - stagePos.x) / zoom,
      y: (pos.y - stagePos.y) / zoom,
    };
  };

  const handlePointerDown = () => {
    if (tool === 'pan') return;
    const pos = getPointerPos();
    if (!pos) return;

    if (tool === 'text') {
      setPendingTextPos(pos);
      setTextInputValue('');
      return;
    }

    isDrawingRef.current = true;
    const id = `shape_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const normalizedOpacity = opacity / 100;

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      const size =
        tool === 'eraser' ? eraserSize : tool === 'pencil' ? Math.max(1, Math.min(brushSize, 8)) : brushSize;
      const newShape: SketchShape = {
        id,
        tool,
        color,
        strokeWidth: size,
        opacity: tool === 'eraser' ? 1 : tool === 'brush' ? normalizedOpacity * 0.85 : normalizedOpacity,
        points: [pos.x, pos.y],
      };
      setShapes((prev) => [...prev, newShape]);
    } else if (tool === 'line' || tool === 'arrow') {
      const newShape: SketchShape = {
        id,
        tool,
        color,
        strokeWidth,
        opacity: normalizedOpacity,
        points: [pos.x, pos.y, pos.x, pos.y],
      };
      setShapes((prev) => [...prev, newShape]);
    } else if (tool === 'rect') {
      const newShape: SketchShape = {
        id,
        tool,
        color,
        strokeWidth,
        opacity: normalizedOpacity,
        x: pos.x,
        y: pos.y,
        width: 0,
        height: 0,
      };
      setShapes((prev) => [...prev, newShape]);
    } else if (tool === 'ellipse') {
      const newShape: SketchShape = {
        id,
        tool,
        color,
        strokeWidth,
        opacity: normalizedOpacity,
        x: pos.x,
        y: pos.y,
        radiusX: 0,
        radiusY: 0,
      };
      setShapes((prev) => [...prev, newShape]);
    }
  };

  const handlePointerMove = () => {
    if (!isDrawingRef.current || tool === 'pan' || tool === 'text') return;
    const pos = getPointerPos();
    if (!pos) return;

    setShapes((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = { ...next[next.length - 1] };

      if (last.tool === 'pencil' || last.tool === 'brush' || last.tool === 'eraser') {
        last.points = [...(last.points || []), pos.x, pos.y];
      } else if (last.tool === 'line' || last.tool === 'arrow') {
        const pts = last.points || [0, 0, 0, 0];
        last.points = [pts[0], pts[1], pos.x, pos.y];
      } else if (last.tool === 'rect') {
        last.width = pos.x - (last.x || 0);
        last.height = pos.y - (last.y || 0);
      } else if (last.tool === 'ellipse') {
        last.radiusX = Math.abs(pos.x - (last.x || 0));
        last.radiusY = Math.abs(pos.y - (last.y || 0));
      }

      next[next.length - 1] = last;
      return next;
    });
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setShapes((curr) => {
      commitHistory(curr);
      return curr;
    });
  };

  const handleConfirmText = () => {
    if (!pendingTextPos || !textInputValue.trim()) {
      setPendingTextPos(null);
      return;
    }
    const newText: SketchShape = {
      id: `text_${Date.now()}`,
      tool: 'text',
      color,
      strokeWidth,
      opacity: opacity / 100,
      x: pendingTextPos.x,
      y: pendingTextPos.y,
      text: textInputValue.trim(),
      fontSize: Math.max(14, brushSize + 10),
    };
    const next = [...shapes, newText];
    setShapes(next);
    commitHistory(next);
    setPendingTextPos(null);
    setTextInputValue('');
  };

  const exportCanvasDataUrl = (overlayOnly = false): string | null => {
    if (overlayOnly && drawingLayerRef.current) {
      return drawingLayerRef.current.toDataURL({ pixelRatio: 2 });
    }
    if (!stageRef.current) return null;
    // Reset zoom/pan momentarily for crisp full export
    const stage = stageRef.current;
    const prevScale = stage.scale();
    const prevPos = stage.position();
    stage.scale({ x: 1, y: 1 });
    stage.position({ x: 0, y: 0 });
    const url = stage.toDataURL({ pixelRatio: 2 });
    stage.scale(prevScale);
    stage.position(prevPos);
    return url;
  };

  const handleSave = () => {
    const url = exportCanvasDataUrl(transparentOverlay);
    if (!url) return;
    onSaveSketch(url);
    onNotify('success', 'Drawing saved successfully', 'Your sketch has been saved to this session.');
  };

  const handleDownload = (overlayOnly = false) => {
    const url = exportCanvasDataUrl(overlayOnly);
    if (!url) return;
    const suffix = overlayOnly ? 'sketch_overlay' : 'sketch';
    downloadDataUrl(url, `imagerestore_${suffix}.png`);
    onNotify('success', 'Image downloaded successfully', `imagerestore_${suffix}.png`);
  };

  const handleClearCanvas = () => {
    setShapes([]);
    commitHistory([]);
    setShowClearConfirm(false);
    onNotify('info', 'Canvas cleared');
  };

  const tools: Array<{ id: DrawingTool; label: string; icon: typeof Pencil }> = [
    { id: 'pencil', label: 'Freehand Pencil', icon: Pencil },
    { id: 'brush', label: 'Brush', icon: Paintbrush },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'line', label: 'Straight Line', icon: Minus },
    { id: 'rect', label: 'Rectangle', icon: Square },
    { id: 'ellipse', label: 'Circle / Ellipse', icon: Circle },
    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
    { id: 'text', label: 'Text Annotation', icon: Type },
    { id: 'pan', label: 'Pan Canvas', icon: Hand },
  ];

  return (
    <div className="flex h-full flex-col lg:flex-row overflow-hidden">
      {/* Left Drawing Toolbar */}
      <div className="flex lg:flex-col items-center gap-1.5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0a0f1d] p-2 overflow-x-auto lg:overflow-y-auto shrink-0">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              title={t.label}
              aria-label={t.label}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}

        <div className="h-6 w-px lg:h-px lg:w-6 bg-slate-200 dark:bg-slate-800 my-1" />

        <button
          type="button"
          onClick={handleUndo}
          disabled={!canUndo}
          title="Undo"
          aria-label="Undo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={!canRedo}
          title="Redo"
          aria-label="Redo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowClearConfirm(true)}
          disabled={shapes.length === 0}
          title="Clear Canvas"
          aria-label="Clear Canvas"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10 disabled:opacity-35"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Center Konva Stage */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden bg-slate-100 dark:bg-[#070b14]">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0a0f1d]/90 px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Sketch Studio
            </span>
            <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[11px] font-mono text-blue-500">
              {canvasSize.width}×{canvasSize.height}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Zoom Controls */}
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111829] p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))}
                title="Zoom Out"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))}
                title="Zoom In"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setStagePos({ x: 0, y: 0 });
                }}
                title="Reset View"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111829] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5 text-blue-500" />
              Save
            </button>
            <button
              type="button"
              onClick={() => handleDownload(transparentOverlay)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              Export PNG
            </button>
          </div>
        </div>

        {/* Canvas Container */}
        <div
          ref={containerRef}
          className="relative flex-1 overflow-auto flex items-center justify-center p-4 sm:p-6 studio-checkerboard"
        >
          <div
            className={`rounded-xl shadow-2xl ring-1 ring-slate-300 dark:ring-slate-700/80 overflow-hidden ${
              tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
          >
            <Stage
              ref={stageRef}
              width={canvasSize.width}
              height={canvasSize.height}
              scaleX={zoom}
              scaleY={zoom}
              x={stagePos.x}
              y={stagePos.y}
              draggable={tool === 'pan'}
              onDragEnd={(e) => {
                if (tool === 'pan') {
                  setStagePos({ x: e.target.x(), y: e.target.y() });
                }
              }}
              onMouseDown={handlePointerDown}
              onMouseMove={handlePointerMove}
              onMouseUp={handlePointerUp}
              onTouchStart={handlePointerDown}
              onTouchMove={handlePointerMove}
              onTouchEnd={handlePointerUp}
            >
              {/* Background Layer */}
              <Layer listening={false}>
                {!transparentOverlay && (
                  <Rect
                    x={0}
                    y={0}
                    width={canvasSize.width}
                    height={canvasSize.height}
                    fill="#ffffff"
                  />
                )}
                {useBackgroundImage && bgImgEl && (
                  <KonvaImage
                    image={bgImgEl}
                    x={0}
                    y={0}
                    width={canvasSize.width}
                    height={canvasSize.height}
                  />
                )}
              </Layer>

              {/* Transparent Drawing Overlay Layer */}
              <Layer ref={drawingLayerRef}>
                {shapes.map((shape) => {
                  if (
                    shape.tool === 'pencil' ||
                    shape.tool === 'brush' ||
                    shape.tool === 'eraser'
                  ) {
                    return (
                      <Line
                        key={shape.id}
                        points={shape.points || []}
                        stroke={shape.tool === 'eraser' ? '#000000' : shape.color}
                        strokeWidth={shape.strokeWidth}
                        opacity={shape.opacity}
                        tension={shape.tool === 'brush' ? 0.5 : 0.2}
                        lineCap="round"
                        lineJoin="round"
                        globalCompositeOperation={
                          shape.tool === 'eraser' ? 'destination-out' : 'source-over'
                        }
                      />
                    );
                  }
                  if (shape.tool === 'line') {
                    return (
                      <Line
                        key={shape.id}
                        points={shape.points || []}
                        stroke={shape.color}
                        strokeWidth={shape.strokeWidth}
                        opacity={shape.opacity}
                        lineCap="round"
                      />
                    );
                  }
                  if (shape.tool === 'arrow') {
                    return (
                      <Arrow
                        key={shape.id}
                        points={shape.points || []}
                        stroke={shape.color}
                        fill={shape.color}
                        strokeWidth={shape.strokeWidth}
                        opacity={shape.opacity}
                        pointerLength={10}
                        pointerWidth={10}
                      />
                    );
                  }
                  if (shape.tool === 'rect') {
                    return (
                      <Rect
                        key={shape.id}
                        x={shape.x || 0}
                        y={shape.y || 0}
                        width={shape.width || 0}
                        height={shape.height || 0}
                        stroke={shape.color}
                        strokeWidth={shape.strokeWidth}
                        opacity={shape.opacity}
                      />
                    );
                  }
                  if (shape.tool === 'ellipse') {
                    return (
                      <Ellipse
                        key={shape.id}
                        x={shape.x || 0}
                        y={shape.y || 0}
                        radiusX={shape.radiusX || 0}
                        radiusY={shape.radiusY || 0}
                        stroke={shape.color}
                        strokeWidth={shape.strokeWidth}
                        opacity={shape.opacity}
                      />
                    );
                  }
                  if (shape.tool === 'text') {
                    return (
                      <Text
                        key={shape.id}
                        x={shape.x || 0}
                        y={shape.y || 0}
                        text={shape.text || ''}
                        fill={shape.color}
                        fontSize={shape.fontSize || 18}
                        opacity={shape.opacity}
                      />
                    );
                  }
                  return null;
                })}
              </Layer>
            </Stage>
          </div>

          {/* Inline Text Annotation Modal */}
          {pendingTextPos && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-4 shadow-2xl space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Add Text Annotation
                </h3>
                <input
                  type="text"
                  autoFocus
                  value={textInputValue}
                  onChange={(e) => setTextInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmText();
                    if (e.key === 'Escape') setPendingTextPos(null);
                  }}
                  placeholder="Type annotation text..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#131b2e] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingTextPos(null)}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmText}
                    className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Place Text
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Brush & Canvas Settings Panel */}
      <aside className="w-full lg:w-76 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0a0f1d] overflow-y-auto p-4 space-y-4">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0f1628] p-4 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Brush & Stroke Settings
          </h2>

          {/* Color Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Color</span>
              <span className="font-mono text-slate-500">{color}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  className={`h-6 w-6 rounded-lg border transition-transform ${
                    color === c
                      ? 'scale-110 ring-2 ring-blue-500 border-white'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                title="Custom Color"
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </div>
          </div>

          {/* Brush Size 1-50 */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Brush Size</span>
              <span className="font-mono text-blue-500">{brushSize} px</span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
            />
          </div>

          {/* Shape Stroke Thickness */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Shape Stroke</span>
              <span className="font-mono text-blue-500">{strokeWidth} px</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
            />
          </div>

          {/* Eraser Size */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Eraser Size</span>
              <span className="font-mono text-violet-400">{eraserSize} px</span>
            </div>
            <input
              type="range"
              min={4}
              max={60}
              value={eraserSize}
              onChange={(e) => setEraserSize(Number(e.target.value))}
              className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
            />
          </div>

          {/* Opacity */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Opacity</span>
              <span className="font-mono text-slate-500">{opacity}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
            />
          </div>
        </section>

        {/* Canvas Layers */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0f1628] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-violet-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Canvas Layers
            </h2>
          </div>

          <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
              Show Uploaded Image
            </span>
            <input
              type="checkbox"
              checked={useBackgroundImage}
              disabled={!originalImage}
              onChange={(e) => setUseBackgroundImage(e.target.checked)}
              className="accent-blue-600"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>Transparent Overlay Export</span>
            <input
              type="checkbox"
              checked={transparentOverlay}
              onChange={(e) => setTransparentOverlay(e.target.checked)}
              className="accent-blue-600"
            />
          </label>

          <button
            type="button"
            onClick={() => handleDownload(true)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Download Transparent Overlay PNG
          </button>
        </section>

        {savedSketchUrl && (
          <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-2">
            <p className="text-xs font-semibold text-emerald-500">Last Saved Sketch</p>
            <img
              src={savedSketchUrl}
              alt="Saved sketch preview"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 object-contain max-h-32 studio-checkerboard"
            />
          </section>
        )}
      </aside>

      <ConfirmDialog
        open={showClearConfirm}
        title="Clear Sketch Canvas?"
        description="This will remove all strokes, shapes, and text annotations from your current drawing. You can still use Undo immediately if needed."
        confirmLabel="Clear Canvas"
        onConfirm={handleClearCanvas}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
}
