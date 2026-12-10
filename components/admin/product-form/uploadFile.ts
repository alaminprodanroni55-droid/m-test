// components/admin/product-form/uploadFile.ts
// Shared upload helper for the product form. Posts a single file to the
// upload API under the given storage folder and resolves to the hosted URL,
// or null when the transfer fails.

export async function uploadFile(file: File, folder: string): Promise<string | null> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  try {
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      return data.url as string;
    }
    return null;
  } catch {
    return null;
  }
}
