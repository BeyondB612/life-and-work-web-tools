export interface FileSaveHandle {
  createWritable?: () => Promise<FileSystemWritableFileStream>;
  getFile?: () => Promise<File>;
}

export interface FileSystemWritableFileStream {
  write: (data: BufferSource | Blob | string) => Promise<void>;
  close: () => Promise<void>;
  abort?: () => Promise<void>;
}

export interface OpfsDirectoryHandle {
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<OpfsDirectoryHandle>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileSaveHandle>;
  removeEntry: (name: string, options?: { recursive?: boolean }) => Promise<void>;
}

export type DiskSaveStreamResult =
  | { status: 'opened'; stream: FileSystemWritableFileStream }
  | { status: 'cancelled' }
  | { status: 'unsupported' };

const OPFS_TEMP_DIR = 'temp-file-transfer-downloads';

type WindowWithPicker = Window & {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSaveHandle>;
};

export function supportsFileSystemAccess(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as WindowWithPicker).showSaveFilePicker === 'function';
}

export function supportsOpfsStreaming(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof navigator.storage?.getDirectory === 'function';
}

export function supportsDiskStreaming(): boolean {
  return supportsFileSystemAccess() || supportsOpfsStreaming();
}

export async function openDiskSaveStream(suggestedName: string): Promise<DiskSaveStreamResult> {
  const picker =
    typeof window !== 'undefined' ? (window as WindowWithPicker).showSaveFilePicker : undefined;
  if (!picker) return { status: 'unsupported' };

  try {
    const handle = await picker({ suggestedName });
    if (!handle.createWritable) return { status: 'unsupported' };
    return { status: 'opened', stream: await handle.createWritable() };
  } catch (err) {
    // User cancelled the save dialog
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    throw err;
  }
}

export function triggerFileDownload(
  fileOrBlob: Blob,
  fileName: string,
  onAfterRevoke?: () => void
): void {
  const url = URL.createObjectURL(fileOrBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'download';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onAfterRevoke?.();
  }, 60_000);
}

export async function openOpfsSaveStream(
  tempId: string,
  fileName: string,
  mimeType: string,
  options?: {
    getRoot?: () => Promise<OpfsDirectoryHandle>;
    onDownload?: (file: Blob, name: string, onCleanup: () => void) => void;
  }
): Promise<FileSystemWritableFileStream | null> {
  const getRoot =
    options?.getRoot ??
    (supportsOpfsStreaming()
      ? () => navigator.storage.getDirectory() as unknown as Promise<OpfsDirectoryHandle>
      : null);
  if (!getRoot) return null;

  try {
    const root = await getRoot();
    const dir = await root.getDirectoryHandle(OPFS_TEMP_DIR, { create: true });
    const fileHandle = await dir.getFileHandle(tempId, { create: true });

    if (typeof fileHandle.createWritable !== 'function' || typeof fileHandle.getFile !== 'function') {
      await dir.removeEntry(tempId).catch(() => {});
      return null;
    }

    const writable = await fileHandle.createWritable();
    const removeTemp = () => {
      void dir.removeEntry(tempId).catch(() => {});
    };

    return {
      write: (data) => writable.write(data),
      close: async () => {
        await writable.close();
        const diskFile = await fileHandle.getFile!();
        const downloadBlob =
          mimeType && diskFile.type !== mimeType
            ? diskFile.slice(0, diskFile.size, mimeType)
            : diskFile;
        const dispatch = options?.onDownload ?? triggerFileDownload;
        dispatch(downloadBlob, fileName, removeTemp);
      },
      abort: async () => {
        try {
          await writable.abort?.();
        } catch {
          // Ignore abort errors
        }
        await dir.removeEntry(tempId).catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

export async function cleanupOpfsTempFiles(
  getRoot?: () => Promise<OpfsDirectoryHandle>
): Promise<void> {
  const resolveRoot =
    getRoot ??
    (supportsOpfsStreaming()
      ? () => navigator.storage.getDirectory() as unknown as Promise<OpfsDirectoryHandle>
      : null);
  if (!resolveRoot) return;

  try {
    const root = await resolveRoot();
    await root.removeEntry(OPFS_TEMP_DIR, { recursive: true });
  } catch {
    // Directory may not exist yet; ignore
  }
}

export function triggerBlobDownload(
  chunks: BlobPart[],
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob(chunks, { type: mimeType || 'application/octet-stream' });
  triggerFileDownload(blob, fileName);
}
