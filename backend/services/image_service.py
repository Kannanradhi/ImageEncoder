import base64
import io
import time
from typing import Tuple

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

SUPPORTED_FORMATS = {"JPEG", "JPG", "PNG", "WEBP"}
MAX_IMAGE_PIXELS = 4096 * 4096


class ImageValidationError(ValueError):
    """Raised when an uploaded image fails format or dimension validation."""


def decode_image_bytes(image_bytes: bytes) -> Tuple[Image.Image, str]:
    """Validate raw bytes and decode into an RGB PIL Image along with its format."""
    if not image_bytes:
        raise ImageValidationError("Uploaded file is empty.")

    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.verify()
        img = Image.open(io.BytesIO(image_bytes))
        fmt = (img.format or "").upper()
        if fmt not in SUPPORTED_FORMATS:
            raise ImageValidationError(
                f"Unsupported image format '{fmt or 'unknown'}'. Supported formats: JPG, JPEG, PNG, WEBP."
            )
        width, height = img.size
        if width <= 0 or height <= 0:
            raise ImageValidationError("Image has invalid zero dimensions.")
        if width * height > MAX_IMAGE_PIXELS:
            raise ImageValidationError(
                f"Image resolution ({width}x{height}) exceeds maximum supported pixel limit."
            )
        rgb_img = img.convert("RGB")
        return rgb_img, fmt
    except ImageValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError(f"Invalid or corrupted image file: {exc}") from exc


def encode_png_data_url(pil_image: Image.Image) -> str:
    """Encode a PIL Image as a base64 PNG data URL."""
    buffer = io.BytesIO()
    pil_image.save(buffer, format="PNG", optimize=True)
    b64 = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def apply_degradation(
    image_bytes: bytes,
    blur_intensity: float = 0.0,
    noise_intensity: float = 0.0,
) -> dict:
    """Apply Gaussian blur and Gaussian noise to an uploaded image.

    blur_intensity: 0.0 to 100.0
    noise_intensity: 0.0 to 100.0 (50.0 corresponds to sigma=0.3 in [0, 1] space,
                     matching the ImageEncoder.ipynb training noise level)
    """
    start = time.perf_counter()
    blur_val = float(np.clip(blur_intensity, 0.0, 100.0))
    noise_val = float(np.clip(noise_intensity, 0.0, 100.0))

    pil_img, _ = decode_image_bytes(image_bytes)
    orig_w, orig_h = pil_img.size

    arr = np.asarray(pil_img, dtype=np.float32) / 255.0

    if blur_val > 0.0:
        # Map 0..100 -> odd kernel size 3..41 and sigma 0.3..15.0
        radius = max(1, int(round((blur_val / 100.0) * 20)))
        ksize = radius * 2 + 1
        sigma = max(0.3, (blur_val / 100.0) * 15.0)
        arr = cv2.GaussianBlur(arr, (ksize, ksize), sigmaX=sigma, sigmaY=sigma)

    if noise_val > 0.0:
        # Map 0..100 -> noise factor 0.0..0.6 (50 -> 0.3, matching notebook)
        noise_sigma = (noise_val / 100.0) * 0.6
        noise = np.random.normal(loc=0.0, scale=noise_sigma, size=arr.shape).astype(np.float32)
        arr = arr + noise

    arr = np.clip(arr, 0.0, 1.0)
    out_uint8 = (arr * 255.0).round().astype(np.uint8)
    out_img = Image.fromarray(out_uint8, mode="RGB")

    elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
    return {
        "image": encode_png_data_url(out_img),
        "width": orig_w,
        "height": orig_h,
        "blur": blur_val,
        "noise": noise_val,
        "processing_time_ms": elapsed_ms,
    }
