const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

export async function api(path, { method = "GET", token, body } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  let requestBody = body;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: requestBody,
  });
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json")
    ? await response.json()
    : null;
  if (!response.ok) {
    const validationMessage =
      result?.errors && Object.values(result.errors).flat()[0];
    const error = new Error(
      validationMessage ||
        result?.message ||
        `Permintaan gagal (${response.status}).`,
    );
    error.status = response.status;
    throw error;
  }
  if (!result && response.status !== 204)
    throw new Error("Server mengirim respons yang tidak dapat dibaca.");
  return result;
}

export async function downloadFile(path, token, filename) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: "application/octet-stream",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(
      result?.message || `Berkas tidak dapat diunduh (${response.status}).`,
    );
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "materi";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
