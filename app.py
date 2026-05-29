import cv2
import numpy as np
from datetime import datetime
from backend.emotion_detector import detect_emotion

face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

THEMES = {
    "happy": {
        "label": "Feliz",
        "emoji": "☺",
        "bg": (245, 225, 255),
        "card": (250, 235, 255),
        "accent": (180, 90, 255),
        "message": "Que bom sentir essa energia. O ambiente acompanha a tua leveza.",
        "tip": "Aproveita esta energia positiva."
    },
    "neutral": {
        "label": "Calmo",
        "emoji": "•",
        "bg": (240, 225, 255),
        "card": (250, 238, 255),
        "accent": (170, 110, 240),
        "message": "O ambiente está tranquilo. Continua presente no momento.",
        "tip": "Respira e mantém o equilíbrio."
    },
    "sad": {
        "label": "Triste",
        "emoji": "☹",
        "bg": (235, 220, 255),
        "card": (245, 232, 255),
        "accent": (190, 100, 255),
        "message": "Está tudo bem sentir assim. Respira fundo, estás a fazer o teu melhor.",
        "tip": "Cada emoção é temporária."
    },
    "surprise": {
        "label": "Surpreendido",
        "emoji": "!",
        "bg": (245, 220, 255),
        "card": (252, 235, 255),
        "accent": (210, 100, 255),
        "message": "Algo chamou a tua atenção. O ambiente adapta-se ao teu estado.",
        "tip": "Observa o momento com calma."
    },
    "angry": {
        "label": "Intenso",
        "emoji": "!",
        "bg": (235, 215, 250),
        "card": (248, 232, 255),
        "accent": (150, 70, 230),
        "message": "Vamos desacelerar. Inspira, expira e dá espaço ao momento.",
        "tip": "Pausa por alguns segundos."
    },
    "fear": {
        "label": "Alerta",
        "emoji": "◦",
        "bg": (230, 220, 255),
        "card": (245, 235, 255),
        "accent": (160, 100, 245),
        "message": "O ambiente torna-se mais suave para te transmitir segurança.",
        "tip": "Estás num espaço seguro."
    },
    "disgust": {
        "label": "Desconforto",
        "emoji": "–",
        "bg": (235, 225, 250),
        "card": (248, 238, 255),
        "accent": (150, 100, 220),
        "message": "O sistema ajusta-se para criar uma sensação mais confortável.",
        "tip": "O ambiente adapta-se a ti."
    }
}

current_emotion = "neutral"
last_detection_time = datetime.now()

DETECTION_INTERVAL = 2.5
MIN_CONFIDENCE = 35


def draw_text(img, text, pos, scale=0.7, color=(45, 25, 75), thickness=2):
    cv2.putText(img, text, pos, cv2.FONT_HERSHEY_SIMPLEX, scale, color, thickness, cv2.LINE_AA)


def rect(img, x, y, w, h, color):
    cv2.rectangle(img, (x, y), (x + w, y + h), color, -1)


def draw_wrapped_text(img, text, x, y, max_chars, color, scale=0.55):
    words = text.split()
    line = ""
    for word in words:
        if len(line + " " + word) <= max_chars:
            line += " " + word
        else:
            draw_text(img, line.strip(), (x, y), scale, color, 1)
            y += 30
            line = word
    if line:
        draw_text(img, line.strip(), (x, y), scale, color, 1)


def draw_face_corners(frame, x, y, w, h, color):
    length = 45
    thickness = 5

    points = [
        ((x, y), (x + length, y)), ((x, y), (x, y + length)),
        ((x + w, y), (x + w - length, y)), ((x + w, y), (x + w, y + length)),
        ((x, y + h), (x + length, y + h)), ((x, y + h), (x, y + h - length)),
        ((x + w, y + h), (x + w - length, y + h)), ((x + w, y + h), (x + w, y + h - length))
    ]

    for p1, p2 in points:
        cv2.line(frame, p1, p2, color, thickness, cv2.LINE_AA)


def create_interface(camera_frame, emotion, face_detected):
    theme = THEMES.get(emotion, THEMES["neutral"])

    W, H = 1400, 850
    bg = np.zeros((H, W, 3), dtype=np.uint8)
    bg[:] = theme["bg"]

    accent = theme["accent"]
    card = theme["card"]
    text = (45, 25, 75)

    # Header
    draw_text(bg, "Emotion Mirror", (55, 70), 1.25, text, 3)
    draw_text(bg, "Ambiente Interativo", (58, 110), 0.65, (75, 55, 105), 2)

    # Top pill
    rect(bg, 510, 35, 390, 70, (250, 230, 255))
    draw_text(bg, "A observar o teu rosto...", (560, 80), 0.65, text, 2)

    # Camera card
    cam_x, cam_y = 45, 150
    cam_w, cam_h = 820, 540

    camera_frame = cv2.resize(camera_frame, (cam_w, cam_h))

    overlay = camera_frame.copy()
    overlay[:] = accent
    camera_frame = cv2.addWeighted(overlay, 0.10, camera_frame, 0.90, 0)

    bg[cam_y:cam_y + cam_h, cam_x:cam_x + cam_w] = camera_frame

    # Status pill inside camera
    rect(bg, cam_x + 30, cam_y + 30, 210, 55, accent)
    status = "Rosto detetado" if face_detected else "A procurar rosto"
    draw_text(bg, status, (cam_x + 55, cam_y + 67), 0.58, (255, 255, 255), 2)

    # Right emotional card
    panel_x, panel_y = 905, 150
    panel_w, panel_h = 450, 540
    rect(bg, panel_x, panel_y, panel_w, panel_h, card)

    draw_text(bg, "Estado emocional", (panel_x + 45, panel_y + 75), 0.8, text, 2)
    draw_text(bg, theme["emoji"], (panel_x + 55, panel_y + 165), 1.8, (110, 45, 140), 3)
    draw_text(bg, theme["label"], (panel_x + 170, panel_y + 160), 1.3, accent, 3)

    draw_text(bg, "Resposta do ambiente", (panel_x + 45, panel_y + 250), 0.68, text, 2)

    rect(bg, panel_x + 45, panel_y + 285, panel_w - 90, 120, (255, 245, 255))
    draw_wrapped_text(
        bg,
        theme["message"],
        panel_x + 70,
        panel_y + 335,
        34,
        (70, 45, 95),
        0.55
    )

    draw_text(bg, "O ambiente esta a adaptar-se a ti", (panel_x + 60, panel_y + 480), 0.62, text, 2)

    # Bottom cards
    bottom_y = 725

    rect(bg, 45, bottom_y, 390, 75, card)
    draw_text(bg, "Dica do dia", (80, bottom_y + 35), 0.65, text, 2)
    draw_text(bg, theme["tip"], (80, bottom_y + 62), 0.48, (85, 60, 110), 1)

    rect(bg, 475, bottom_y, 390, 75, card)
    draw_text(bg, "Ambiente ativo", (510, bottom_y + 35), 0.65, text, 2)
    draw_text(bg, "Luzes suaves  |  Tons relaxantes", (510, bottom_y + 62), 0.48, (85, 60, 110), 1)

    rect(bg, 905, bottom_y, 450, 75, card)
    draw_text(bg, "Modo", (940, bottom_y + 35), 0.65, text, 2)
    draw_text(bg, "Face principal em tempo real", (940, bottom_y + 62), 0.48, (85, 60, 110), 1)

    return bg


cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Erro ao abrir a webcam.")
    exit()

print("Emotion Mirror iniciado.")
print("Pressiona Q para sair.")

while True:
    ret, frame = cap.read()

    if not ret:
        break

    frame = cv2.flip(frame, 1)
    camera_frame = cv2.resize(frame, (820, 540))

    gray = cv2.cvtColor(camera_frame, cv2.COLOR_BGR2GRAY)

    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.15,
        minNeighbors=8,
        minSize=(120, 120)
    )

    face_detected = len(faces) > 0

    if face_detected:
        x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
        theme = THEMES.get(current_emotion, THEMES["neutral"])
        draw_face_corners(camera_frame, x, y, w, h, theme["accent"])

    seconds = (datetime.now() - last_detection_time).total_seconds()

    if face_detected and seconds >= DETECTION_INTERVAL:
        x, y, w, h = max(faces, key=lambda f: f[2] * f[3])

        margin = 35
        x1 = max(x - margin, 0)
        y1 = max(y - margin, 0)
        x2 = min(x + w + margin, camera_frame.shape[1])
        y2 = min(y + h + margin, camera_frame.shape[0])

        face_roi = camera_frame[y1:y2, x1:x2]

        detected_emotion, scores = detect_emotion(face_roi)
        confidence = scores.get(detected_emotion, 0)

        if detected_emotion in THEMES and confidence >= MIN_CONFIDENCE:
            current_emotion = detected_emotion

        last_detection_time = datetime.now()

    ui = create_interface(camera_frame, current_emotion, face_detected)

    cv2.imshow("Emotion Mirror", ui)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()