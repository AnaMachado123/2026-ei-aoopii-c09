const API_URL = "http://127.0.0.1:8000";

export async function detectEmotionFromImage(imageSrc) {
  if (!imageSrc) {
    return null;
  }

  const response = await fetch(imageSrc);
  const blob = await response.blob();

  const formData = new FormData();
  formData.append("file", blob, "frame.jpg");

  const apiResponse = await fetch(`${API_URL}/detect-emotion`, {
    method: "POST",
    body: formData,
  });

  if (!apiResponse.ok) {
    throw new Error("Failed to detect emotion");
  }

  return await apiResponse.json();
}