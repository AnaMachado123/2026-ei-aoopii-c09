from deepface import DeepFace
import cv2

DEFAULT_EMOTION = "neutral"

SUPPORTED_EMOTIONS = {
    "angry",
    "disgust",
    "fear",
    "happy",
    "sad",
    "surprise",
    "neutral",
}


def to_float(value):
    try:
        return float(value)
    except Exception:
        return 0.0


def normalize_scores(raw_scores):
    return {
        emotion: round(to_float(raw_scores.get(emotion, 0.0)), 2)
        for emotion in SUPPORTED_EMOTIONS
    }


def preprocess_frame(frame):
    frame = cv2.resize(frame, (224, 224))
    frame = cv2.convertScaleAbs(frame, alpha=1.04, beta=4)
    return frame


def interpret_emotion(scores):
    happy = scores.get("happy", 0)
    sad = scores.get("sad", 0)
    angry = scores.get("angry", 0)
    fear = scores.get("fear", 0)
    surprise = scores.get("surprise", 0)
    disgust = scores.get("disgust", 0)
    neutral = scores.get("neutral", 0)

    if happy >= 55:
        return "happy"

    if angry >= 30:
        return "angry"

    if disgust >= 20:
        return "disgust"

    if fear >= 40:
        return "fear"

    if surprise >= 45 and fear < 35:
        return "surprise"

    if sad >= 8 and neutral < 90:
        return "sad"

    if fear >= 25 and surprise >= 25:
        return "fear"

    if angry >= 12 and (fear >= 20 or surprise >= 20):
        return "angry"

    if neutral >= 70:
        secondary = max(happy, sad, angry, fear, surprise, disgust)

        if secondary < 10:
            return "neutral"

    return max(scores, key=scores.get)


def get_confidence_level(confidence):
    if confidence >= 70:
        return "high"
    if confidence >= 35:
        return "medium"
    return "low"


def detect_emotion(frame):
    try:
        processed_frame = preprocess_frame(frame)

        result = DeepFace.analyze(
            img_path=processed_frame,
            actions=["emotion"],
            enforce_detection=False,
            detector_backend="skip",
            silent=True,
        )

        if isinstance(result, list):
            result = result[0]

        raw_scores = result.get("emotion", {})
        scores = normalize_scores(raw_scores)

        raw_emotion = str(result.get("dominant_emotion", DEFAULT_EMOTION)).lower()
        interpreted_emotion = interpret_emotion(scores)
        confidence = scores.get(interpreted_emotion, 0.0)

        return {
            "emotion": interpreted_emotion,
            "confidence": float(confidence),
            "confidence_level": get_confidence_level(confidence),
            "scores": scores,
            "raw_emotion": raw_emotion,
        }

    except Exception as e:
        return {
            "emotion": DEFAULT_EMOTION,
            "confidence": 0.0,
            "confidence_level": "error",
            "scores": {
                "angry": 0,
                "disgust": 0,
                "fear": 0,
                "happy": 0,
                "sad": 0,
                "surprise": 0,
                "neutral": 100,
            },
            "raw_emotion": DEFAULT_EMOTION,
            "error": str(e),
        }