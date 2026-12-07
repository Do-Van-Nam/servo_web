const EXTENSIONS: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const FOLDERS = { 'dish-image': 'dishes' } as const;
export type UploadPurpose = keyof typeof FOLDERS;

/** Object key `dishes/<id>.<ext>`; the id is generated server-side so clients cannot pick paths. */
export function uploadKey(purpose: UploadPurpose, contentType: string, id: string): string {
  const ext = EXTENSIONS[contentType];
  if (!ext) throw new Error(`Unsupported content type ${contentType}`);
  return `${FOLDERS[purpose]}/${id}.${ext}`;
}
