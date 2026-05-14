from deepface import DeepFace


def detect_emotion(frame):
    try:
        result = DeepFace.analyze(
            frame,
            actions=["emotion"],
            enforce_detection=False
        )

        if isinstance(result, list):
            result = result[0]

        emotion = result.get("dominant_emotion", "neutral")
        scores = result.get("emotion", {})

        return emotion, scores

    except Exception:
        return "neutral", {}