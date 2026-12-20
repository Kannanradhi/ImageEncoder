import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from services.image_service import ImageValidationError, apply_degradation
from services.model_service import model_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load the Keras autoencoder once on server startup."""
    model_service.load()
    yield


app = FastAPI(
    title="ImageRestore AI API",
    description="Backend inference and image processing API for ImageRestore AI.",
    version="1.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
)
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """Health check endpoint reporting backend and model readiness."""
    return {
        "status": "ok" if model_service.is_loaded else "degraded",
        "model_loaded": model_service.is_loaded,
        "model_file": model_service.model_path.name,
        "input_shape": [None, model_service.input_height, model_service.input_width, model_service.input_channels],
        "color_mode": "RGB" if model_service.input_channels == 3 else "Grayscale",
        "error": model_service.load_error,
    }


@app.get("/model-info")
async def get_model_info():
    """Return full model architecture, training parameters, and known limitations."""
    return model_service.get_model_info()


@app.post("/degrade")
async def degrade_image(
    file: UploadFile = File(...),
    blur: float = Form(0.0),
    noise: float = Form(0.0),
):
    """Apply configurable Gaussian blur and Gaussian noise to an uploaded image."""
    try:
        image_bytes = await file.read()
        result = apply_degradation(image_bytes, blur_intensity=blur, noise_intensity=noise)
        return result
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image degradation failed: {exc}") from exc


@app.post("/restore")
async def restore_image(
    file: UploadFile = File(...),
    preserve_aspect_ratio: bool = Form(True),
):
    """Restore a degraded image using the loaded Convolutional Autoencoder."""
    try:
        image_bytes = await file.read()
        result = model_service.restore(image_bytes, preserve_aspect_ratio=preserve_aspect_ratio)
        return result
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Model inference failed: {exc}") from exc


@app.post("/predict")
async def predict_image(
    file: UploadFile = File(...),
    preserve_aspect_ratio: bool = Form(True),
):
    """Alias for /restore providing raw autoencoder prediction output."""
    return await restore_image(file=file, preserve_aspect_ratio=preserve_aspect_ratio)
