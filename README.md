# Emotion Mirror

**Emotion Mirror** is an interactive web application that detects facial expressions in real time through the webcam and adapts the user experience according to the detected emotional state.

The project combines **computer vision, emotion recognition and frontend interaction** to create a continuous feedback loop between the user and the application.

## About

The goal of Emotion Mirror is to explore how software can respond dynamically to human emotions.

The application continuously analyzes facial expressions and reflects the detected emotional state through different interface elements, including **music, colors, personalized messages and visual analytics**.

The system combines client-side facial tracking with backend emotion analysis to provide a responsive and interactive experience.

## Features

* Real-time facial expression detection
* Emotion classification
* Facial tracking with MediaPipe
* Emotion analysis with DeepFace
* Adaptive interface based on detected emotions

  * Dynamic music
  * Interface color changes
  * Personalized messages
  * Emotion analytics and charts
* Webcam-based real-time interaction

## Tech Stack

### Frontend

* React
* Vite
* JavaScript
* CSS
* MediaPipe Face Landmarker
* React Webcam

### Backend

* Python
* FastAPI
* OpenCV
* NumPy
* DeepFace
* Uvicorn

## System Architecture

```text
Webcam
   ↓
MediaPipe Face Landmarker
   ↓
Face detection and tracking
   ↓
Frame sent to the backend
   ↓
DeepFace emotion classification
   ↓
Emotion processing
   ↓
Adaptive interface
Music · Colors · Messages · Analytics
```

## Running the Project

### Clone the repository

```bash
git clone <repository-url>
cd EmotionMirror
```

### Start the backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Start the frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open:

```text
http://localhost:5173
```

Allow webcam access when requested. The application will automatically start detecting and analyzing facial expressions in real time.

## Team

**Ana Carolina Machado** — 31424
**Diana Matos** — 31399

