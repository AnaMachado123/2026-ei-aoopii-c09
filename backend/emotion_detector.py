from deepface import DeepFace


def to_float(value):
    try:
        return float(value)
    except Exception:
        return 0.0


def detect_emotion(frame):
    try:
        result = DeepFace.analyze(
            frame,
            actions=["emotion"],
            enforce_detection=False,
            detector_backend="skip",
            silent=True
        )

        if isinstance(result, list):
            result = result[0]

        emotion = result.get("dominant_emotion", "neutral")
        raw_scores = result.get("emotion", {})

        scores = {
            key: round(to_float(value), 2)
            for key, value in raw_scores.items()
        }

        confidence = scores.get(emotion, 0.0)

        return {
            "emotion": str(emotion),
            "confidence": float(confidence),
            "scores": scores
        }

    except Exception as e:
        return {
            "emotion": "neutral",
            "confidence": 0.0,
            "scores": {},
            "error": str(e)
        }