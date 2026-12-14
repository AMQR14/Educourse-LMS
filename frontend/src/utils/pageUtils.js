export function initials(name = "") {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "E"
  );
}

export function formatDate(
  value,
  options = { day: "numeric", month: "short" },
) {
  if (!value) return "Belum ditentukan";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Belum ditentukan"
    : new Intl.DateTimeFormat("id-ID", options).format(date);
}

export function dateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function roleLabel(role) {
  return (
    { admin: "Administrator", guru: "Guru", siswa: "Siswa" }[role] || "Pengguna"
  );
}
