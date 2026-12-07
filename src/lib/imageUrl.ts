/**
 * Injects Cloudinary f_auto,q_auto,w_<width> transforms for faster mobile loading
 * while leaving local or non-Cloudinary URLs unchanged.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  width = 800,
): string {
  if (!url) return "/logo.png";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
  }
  return url;
}
