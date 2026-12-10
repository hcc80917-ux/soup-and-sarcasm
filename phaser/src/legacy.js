// Keep the uploaded release intact, including its original Firebase client.
let originalUrl;
export function attachOriginal(file, anchor) {
  if (originalUrl) URL.revokeObjectURL(originalUrl);
  originalUrl = URL.createObjectURL(file);
  anchor.href = originalUrl;
  anchor.hidden = false;
}
