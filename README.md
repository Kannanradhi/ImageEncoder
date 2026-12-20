# ImageRestore AI

A full-stack AI-powered **Image Restoration & Sketch Studio** web application built with **React, TypeScript, Tailwind CSS, Konva.js**, and a **FastAPI + TensorFlow/Keras** inference backend powered by your trained Convolutional Autoencoder (`denoise.h5`).

---

## Project Structure

```text
DenoiseWebapp/
├── ImageEncoder.ipynb          # Original training notebook (CIFAR-10 RGB Autoencoder)
├── netlify.toml                # Netlify SPA build & redirect configuration
├── .env.example                # Root environment variable reference
├── README.md
├── backend/
│   ├── main.py                 # FastAPI app, CORS, lifespan model loader, endpoints
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example
│   ├── models/
│   │   └── denoise.h5          # Trained Keras Convolutional Autoencoder (195,619 params)
│   └── services/
│       ├── image_service.py    # Image validation, OpenCV Gaussian blur & noise degradation
│       └── model_service.py    # Model loading, preprocessing, inference, postprocessing
└── frontend/
    ├── .env.example            # Frontend VITE_API_BASE_URL config
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── types/studio.ts
        ├── services/api.ts
        ├── utils/imageUtils.ts
        └── components/
            ├── Sidebar.tsx
            ├── DashboardView.tsx
            ├── UploadDropzone.tsx
            ├── RestorationWorkspace.tsx
            ├── SketchStudio.tsx
            ├── ComparisonWorkspace.tsx
            ├── ModelInfoView.tsx
            ├── SettingsView.tsx
            ├── ToastContainer.tsx
            └── ConfirmDialog.tsx
```

---

## Trained Model Details (`denoise.h5`)

- **Architecture:** Symmetric Encoder–Decoder CNN (`Sequential`, 13 layers, 195,619 parameters)
- **Input / Output Shape:** `(None, 32, 32, 3)` — RGB color images normalized to `[0.0, 1.0]`
- **Training Dataset:** CIFAR-10 (`50,000` train / `10,000` test RGB images)
- **Training Noise:** Additive Gaussian noise (`factor = 0.3`, clipped to `[0, 1]`)
- **Loss / Optimizer:** `MAE` / `Adam` (`20` epochs, `batch_size = 128`)
- **Limitation:** Because the model was trained natively at `32×32` RGB resolution, higher-resolution images are downsampled to `32×32` for inference and upscaled back to the original aspect ratio/dimensions.

---

## Running Locally

### 1. Start the FastAPI Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Verify health at `http://localhost:8000/health`.

### 2. Start the React + Vite Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Deployment

### Frontend on Netlify (Static Hosting)

1. Push this repository to GitHub/GitLab.
2. Connect the repository in **Netlify**.
3. Netlify automatically reads `netlify.toml`:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. In Netlify **Site configuration → Environment variables**, add:
   - `VITE_API_BASE_URL` = `https://your-deployed-backend-url.com`
5. Deploy! SPA routing (`/* -> /index.html`) is already configured in `netlify.toml`.

### Backend on a Python Host (Render, Railway, Fly.io, etc.)

Netlify static hosting cannot run TensorFlow/Keras inference. Deploy `backend/` separately:

- **Root directory:** `backend`
- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment variables:**
  - `ALLOWED_ORIGINS` = `https://your-site.netlify.app`
  - `MODEL_PATH` = `models/denoise.h5`
