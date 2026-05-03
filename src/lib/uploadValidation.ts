export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_UPLOAD_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_EXPERIENCE_GALLERY_IMAGES = 8;
export const MAX_EVENT_GALLERY_IMAGES = 8;

export type UploadValidationIssue = {
  fileName: string;
  reason: string;
};

export function formatUploadSize(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)}MB`;
}

export function validateUploadFiles(
  files: File[],
  options: {
    maxFiles: number;
    maxFileSizeBytes?: number;
    allowedMimeTypes?: readonly string[];
  }
) {
  const {
    maxFiles,
    maxFileSizeBytes = MAX_UPLOAD_FILE_SIZE_BYTES,
    allowedMimeTypes = ALLOWED_IMAGE_MIME_TYPES,
  } = options;

  const issues: UploadValidationIssue[] = [];
  const validFiles: File[] = [];

  files.forEach((file, index) => {
    if (!(file instanceof File) || file.size <= 0) {
      issues.push({
        fileName: file?.name || `file-${index + 1}`,
        reason: 'File is empty or invalid.',
      });
      return;
    }

    if (index >= maxFiles) {
      issues.push({
        fileName: file.name,
        reason: `Only ${maxFiles} image${maxFiles === 1 ? '' : 's'} can be uploaded.`,
      });
      return;
    }

    if (file.size > maxFileSizeBytes) {
      issues.push({
        fileName: file.name,
        reason: `File exceeds ${formatUploadSize(maxFileSizeBytes)}.`,
      });
      return;
    }

    if (!allowedMimeTypes.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      issues.push({
        fileName: file.name,
        reason: 'Only JPG, PNG, WEBP, or GIF images are allowed.',
      });
      return;
    }

    validFiles.push(file);
  });

  return {
    issues,
    validFiles,
  };
}
