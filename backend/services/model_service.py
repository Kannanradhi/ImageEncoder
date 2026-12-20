import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import tensorflow as tf
from PIL import Image

from .image_service import decode_image_bytes, encode_png_data_url

DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "denoise.h5"


class ModelService:
    """Manages lifecycle and inference for the trained Keras Convolutional Autoencoder."""

    def __init__(self, model_path: Optional[str] = None) -> None:
        env_path = os.getenv("MODEL_PATH")
        if model_path:
            self.model_path = Path(model_path)
        elif env_path:
            candidate = Path(env_path)
            self.model_path = (
                candidate
                if candidate.is_absolute()
                else Path(__file__).resolve().parent.parent / candidate
            )
        else:
            self.model_path = DEFAULT_MODEL_PATH

        self.model: Optional[tf.keras.Model] = None
        self.load_error: Optional[str] = None
        self.is_dynamic_spatial = False
        self.input_height: Optional[int] = 32
        self.input_width: Optional[int] = 32
        self.input_channels = 3

    def load(self) -> None:
        """Load the trained .h5 model once at backend startup."""
        if not self.model_path.exists():
            self.load_error = f"Model file not found at {self.model_path}"
            self.model = None
            return

        try:
            self.model = tf.keras.models.load_model(str(self.model_path), compile=False)
            shape = self.model.input_shape
            if isinstance(shape, (list, tuple)) and len(shape) == 4:
                h, w, c = shape[1], shape[2], shape[3]
                self.is_dynamic_spatial = h is None or w is None
                self.input_height = int(h) if h is not None else None
                self.input_width = int(w) if w is not None else None
                self.input_channels = int(c or 3)
            self.load_error = None
        except Exception as exc:
            self.load_error = f"Failed to load model: {exc}"
            self.model = None

    @property
    def is_loaded(self) -> bool:
        return self.model is not None

    def get_model_info(self) -> Dict[str, Any]:
        """Return architecture, training metadata, and input/output specifications."""
        layers: List[Dict[str, Any]] = []
        total_params = 0
        if self.model is not None:
            total_params = int(self.model.count_params())
            for layer in self.model.layers:
                cfg = layer.get_config()
                out_shape = getattr(layer, "output_shape", None)
                if out_shape is None and hasattr(layer, "output"):
                    out_shape = tuple(layer.output.shape)
                layers.append(
                    {
                        "name": layer.name,
                        "type": layer.__class__.__name__,
                        "output_shape": [int(x) if x is not None else None for x in out_shape]
                        if out_shape
                        else None,
                        "params": int(layer.count_params()),
                        "activation": cfg.get("activation"),
                        "filters": cfg.get("filters"),
                        "kernel_size": cfg.get("kernel_size"),
                    }
                )

        return {
            "name": "ImageRestore Residual U-Net Autoencoder"
            if self.is_dynamic_spatial
            else "ImageRestore Convolutional Autoencoder",
            "model_loaded": self.is_loaded,
            "model_file": self.model_path.name,
            "load_error": self.load_error,
            "architecture": (
                "Residual U-Net Encoder–Decoder with Skip Connections & Bilinear Upsampling"
                if self.is_dynamic_spatial
                else "Symmetric Encoder–Decoder CNN (Sequential)"
            ),
            "framework": f"TensorFlow {tf.__version__} / Keras",
            "input_shape": [None, self.input_height, self.input_width, self.input_channels],
            "output_shape": [None, self.input_height, self.input_width, self.input_channels],
            "color_mode": "RGB" if self.input_channels == 3 else "Grayscale",
            "total_params": total_params,
            "training_details": {
                "dataset": "CIFAR-10 RGB images",
                "noise_model": "Mixed Gaussian noise (sigma 0.05–0.40) + Gaussian blur"
                if self.is_dynamic_spatial
                else "Gaussian noise (factor=0.3, clipped to [0, 1])",
                "optimizer": "Adam",
                "loss": "0.7 * MAE + 0.3 * (1 - SSIM)" if self.is_dynamic_spatial else "MAE",
                "epochs": 15 if self.is_dynamic_spatial else 20,
                "batch_size": 128,
            },
            "preprocessing": (
                "Convert to RGB, cap longest side at 768px (preserving aspect ratio), pad to multiple of 4, normalize to [0.0, 1.0]."
                if self.is_dynamic_spatial
                else f"Convert to RGB, resize to {self.input_width}x{self.input_height}, normalize pixel values to [0.0, 1.0]."
            ),
            "postprocessing": (
                "Crop padding, clip predictions to [0.0, 1.0], scale to [0, 255] uint8, and restore original dimensions."
            ),
            "limitations": (
                [
                    "Trained on 32x32 natural image patches (CIFAR-10); very large blur kernels (>15px) may only be partially sharpened.",
                    "Trained for photographic noise/blur restoration, not sketch-to-photo generation.",
                ]
                if self.is_dynamic_spatial
                else [
                    f"Native model input resolution is {self.input_width}x{self.input_height} RGB (trained on CIFAR-10). "
                    "Higher-resolution images are downsampled for inference and upscaled back, which limits fine-detail recovery.",
                    "Trained specifically on additive Gaussian noise; extreme motion blur or non-photograph sketches are outside the training distribution.",
                ]
            ),
            "layers": layers,
        }

    def restore(self, image_bytes: bytes, preserve_aspect_ratio: bool = True) -> Dict[str, Any]:
        """Preprocess image, run autoencoder inference, and post-process restored output."""
        if not self.is_loaded or self.model is None:
            raise RuntimeError(self.load_error or "Restoration model is not loaded.")

        start = time.perf_counter()
        pil_img, _ = decode_image_bytes(image_bytes)
        orig_w, orig_h = pil_img.size

        if self.is_dynamic_spatial:
            # High-resolution fully-convolutional inference (cap longest side at 768px for fast CPU inference)
            max_side = 768
            scale = min(1.0, max_side / max(orig_w, orig_h))
            proc_w = max(4, int(round(orig_w * scale)))
            proc_h = max(4, int(round(orig_h * scale)))
            work_img = (
                pil_img.resize((proc_w, proc_h), resample=Image.Resampling.LANCZOS)
                if (proc_w != orig_w or proc_h != orig_h)
                else pil_img
            )
            arr = np.asarray(work_img, dtype=np.float32) / 255.0

            # Reflect-pad to multiple of 4 for 2x MaxPool2D stages
            pad_h = (4 - (proc_h % 4)) % 4
            pad_w = (4 - (proc_w % 4)) % 4
            if pad_h > 0 or pad_w > 0:
                arr = np.pad(arr, ((0, pad_h), (0, pad_w), (0, 0)), mode="reflect")

            batch = np.expand_dims(arr, axis=0)
            pred = self.model.predict(batch, verbose=0)[0]
            pred_cropped = pred[:proc_h, :proc_w, :]
            pred_arr = np.clip(pred_cropped, 0.0, 1.0)
            pred_uint8 = (pred_arr * 255.0).round().astype(np.uint8)
            restored_img = Image.fromarray(pred_uint8, mode="RGB")

            if preserve_aspect_ratio and (proc_w != orig_w or proc_h != orig_h):
                restored_img = restored_img.resize((orig_w, orig_h), resample=Image.Resampling.LANCZOS)
            model_input_size = [proc_w, proc_h]
        else:
            target_w = self.input_width or 32
            target_h = self.input_height or 32
            resized = pil_img.resize((target_w, target_h), resample=Image.Resampling.LANCZOS)
            arr = np.asarray(resized, dtype=np.float32) / 255.0
            batch = np.expand_dims(arr, axis=0)
            pred = self.model.predict(batch, verbose=0)
            pred_arr = np.clip(pred[0], 0.0, 1.0)
            pred_uint8 = (pred_arr * 255.0).round().astype(np.uint8)
            restored_img = Image.fromarray(pred_uint8, mode="RGB")

            if preserve_aspect_ratio and (orig_w != target_w or orig_h != target_h):
                restored_img = restored_img.resize((orig_w, orig_h), resample=Image.Resampling.LANCZOS)
            model_input_size = [target_w, target_h]

        out_w, out_h = restored_img.size
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)

        return {
            "image": encode_png_data_url(restored_img),
            "width": out_w,
            "height": out_h,
            "original_width": orig_w,
            "original_height": orig_h,
            "model_input_size": model_input_size,
            "color_mode": "RGB",
            "inference_time_ms": elapsed_ms,
        }


model_service = ModelService()
