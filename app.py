import cv2
from datetime import datetime
from emotion_detector import detect_emotion

face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

EMOTIONS = {
    "happy": {"label": "Feliz", "color": (0, 255, 255), "message": "Hoje pareces estar com uma energia positiva!"},
    "neutral": {"label": "Neutro", "color": (255, 255, 255), "message": "Pareces tranquilo neste momento."},
    "sad": {"label": "Triste", "color": (255, 0, 0), "message": "O sistema sente uma vibe mais calma em ti."},
    "surprise": {"label": "Surpreendido", "color": (255, 0, 255), "message": "Algo parece ter chamado a tua atencao!"},
    "angry": {"label": "Zangado", "color": (0, 0, 255), "message": "A interface esta a refletir uma energia intensa."},
    "fear": {"label": "Medo", "color": (128, 0, 255), "message": "Foi detetada uma expressao de alerta."},
    "disgust": {"label": "Desagrado", "color": (0, 128, 0), "message": "O sistema detetou uma reacao de desconforto."}
}

current_emotion = "neutral"
emotion_scores = {}
last_detection_time = datetime.now()

DETECTION_INTERVAL = 3
MIN_CONFIDENCE = 45

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Erro ao abrir a webcam.")
    exit()

print("Emotion Mirror iniciado.")
print("Pressiona 'q' para sair.")

while True:
    ret, frame = cap.read()

    if not ret:
        break

    frame = cv2.flip(frame, 1)
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.15,
        minNeighbors=8,
        minSize=(120, 120)
    )

    seconds_since_detection = (datetime.now() - last_detection_time).total_seconds()

    if len(faces) > 0 and seconds_since_detection > DETECTION_INTERVAL:
        # Escolhe a maior face detetada
        x, y, w, h = max(faces, key=lambda face: face[2] * face[3])

        margin = 30
        y1 = max(y - margin, 0)
        y2 = min(y + h + margin, frame.shape[0])
        x1 = max(x - margin, 0)
        x2 = min(x + w + margin, frame.shape[1])

        face_roi = frame[y1:y2, x1:x2]

        detected_emotion, detected_scores = detect_emotion(face_roi)
        detected_confidence = detected_scores.get(detected_emotion, 0)

        if detected_emotion in EMOTIONS and detected_confidence >= MIN_CONFIDENCE:
            current_emotion = detected_emotion
            emotion_scores = detected_scores

        last_detection_time = datetime.now()

    emotion_data = EMOTIONS.get(current_emotion, EMOTIONS["neutral"])
    color = emotion_data["color"]
    label = emotion_data["label"]
    message = emotion_data["message"]
    confidence = emotion_scores.get(current_emotion, 0)

    overlay = frame.copy()
    cv2.rectangle(overlay, (0, 0), (frame.shape[1], 150), color, -1)
    frame = cv2.addWeighted(overlay, 0.22, frame, 0.78, 0)

    for (x, y, w, h) in faces:
        if w * h > 120 * 120:
            cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)
            cv2.putText(frame, f"Emocao: {label}", (x, y - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)

    cv2.putText(frame, "Emotion Mirror", (30, 45),
                cv2.FONT_HERSHEY_SIMPLEX, 1, color, 2)

    cv2.putText(frame, message, (30, 90),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, color, 2)

    cv2.putText(frame, f"Confianca: {confidence:.1f}%", (30, 130),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, color, 2)

    cv2.imshow("Emotion Mirror", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()