/** Saves a file from the app's API to the person's device. */
export async function downloadFile(url: string, fileName: string) {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error("The file couldn't be made. Please try again.");
	}
	const objectUrl = URL.createObjectURL(await response.blob());
	const link = document.createElement("a");
	link.href = objectUrl;
	link.download = fileName;
	link.click();
	URL.revokeObjectURL(objectUrl);
}
