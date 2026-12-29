// Imagens enviadas ficam dentro da própria página, então são reduzidas antes de guardar.
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_SIDE = 1600;

const readAsDataUrl = (blob: Blob) =>
	new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(new Error("Não deu para ler o arquivo"));
		reader.readAsDataURL(blob);
	});

export async function fileToDataUrl(file: File): Promise<string> {
	if (file.size > MAX_FILE_BYTES) throw new Error("O arquivo passa de 8 MB");
	// SVG e GIF perderiam o desenho vetorial ou a animação
	if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return readAsDataUrl(file);
	try {
		const bitmap = await createImageBitmap(file);
		const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
		const canvas = document.createElement("canvas");
		canvas.width = Math.round(bitmap.width * scale);
		canvas.height = Math.round(bitmap.height * scale);
		canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
		return readAsDataUrl(small && small.size < file.size ? small : file);
	} catch {
		return readAsDataUrl(file);
	}
}
