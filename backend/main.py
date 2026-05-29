from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
from emotion_detector import detect_emotion


app = FastAPI(title="Emotion Mirror API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"status": "Emotion Mirror API running"}


@app.post("/detect-emotion")
async def detect_emotion_api(file: UploadFile = File(...)):
    image_bytes = await file.read()

    np_array = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(np_array, cv2.IMREAD_COLOR)

    if frame is None:
        return {
            "emotion": "neutral",
            "confidence": 0,
            "scores": {}
        }

    result = detect_emotion(frame)
    return result