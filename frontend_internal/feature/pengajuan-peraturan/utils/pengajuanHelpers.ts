export const formatTanggalIndo = (val?: string | null): string => {
  if (!val) return "-";
  if (typeof val === "string") {
    const match = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) {
      const localDate = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
      );
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(localDate);
    }
  }
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

export const getPengajuanFileUrl = (
  filePath?: string | null,
  backendUrl = process.env.NEXT_PUBLIC_APP_BACKEND_URL || "http://localhost:8080"
): string | null => {
  if (!filePath) return null;
  if (filePath.startsWith("http")) return filePath;
  if (filePath.includes("uploads/")) {
    return `${backendUrl}/${filePath.replace(/^\/+/, "")}`;
  }
  return `${backendUrl}/uploads/pengajuan-peraturan/${filePath.replace(/^\/+/, "")}`;
};
