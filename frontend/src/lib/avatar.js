// Client-side avatar preprocessing: whatever photo the user picks becomes a
// small square JPEG before upload, so the one-gesture flow (pick → done)
// never ships a 12MB camera original. createImageBitmap applies EXIF
// orientation for us; JPEG (not WebP) keeps old WKWebView happy.

/**
 * Center-crop `file` to a square, downscale it, and re-encode as JPEG.
 *
 * @param {File | Blob} file The image the user picked.
 * @param {number} [size] Output edge length in pixels.
 * @param {number} [quality] JPEG quality (0–1).
 * @returns {Promise<File>} A `File` named avatar.jpg, ready for FormData.
 */
export async function downscaleToSquareJpeg(file, size = 512, quality = 0.85) {
	const bitmap = await createImageBitmap(file);
	try {
		const side = Math.min(bitmap.width, bitmap.height);
		const sx = (bitmap.width - side) / 2;
		const sy = (bitmap.height - side) / 2;

		const canvas = document.createElement('canvas');
		canvas.width = size;
		canvas.height = size;
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Canvas is not available.');
		ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

		const blob = await new Promise((/** @type {(blob: Blob | null) => void} */ resolve) =>
			canvas.toBlob(resolve, 'image/jpeg', quality)
		);
		if (!blob) throw new Error('Could not process that image.');
		return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
	} finally {
		bitmap.close();
	}
}
