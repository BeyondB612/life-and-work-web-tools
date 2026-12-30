import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanupOpfsTempFiles,
  openOpfsSaveStream,
  type OpfsDirectoryHandle,
} from '../src/lib/file-stream.ts';

function createMockOpfs() {
  const dirs = new Map<string, Map<string, Uint8Array[]>>();

  const makeDirHandle = (dirName: string): OpfsDirectoryHandle => {
    const getFiles = () => {
      if (!dirs.has(dirName)) dirs.set(dirName, new Map());
      return dirs.get(dirName)!;
    };

    return {
      getDirectoryHandle: async (name) => makeDirHandle(name),
      getFileHandle: async (name) => {
        const files = getFiles();
        if (!files.has(name)) files.set(name, []);
        return {
          createWritable: async () => ({
            write: async (data) => {
              const bytes =
                data instanceof ArrayBuffer
                  ? new Uint8Array(data)
                  : ArrayBuffer.isView(data)
                    ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
                    : new TextEncoder().encode(String(data));
              files.get(name)?.push(bytes);
            },
            close: async () => {},
            abort: async () => {},
          }),
          getFile: async () => new Blob(files.get(name) ?? []) as unknown as File,
        };
      },
      removeEntry: async (name) => {
        if (dirName === 'root') {
          dirs.delete(name);
        } else {
          dirs.get(dirName)?.delete(name);
        }
      },
    };
  };

  return { dirs, getRoot: async () => makeDirHandle('root') };
}

test('openOpfsSaveStream writes chunks to OPFS, dispatches file download on close, and cleans up', async () => {
  const opfs = createMockOpfs();
  let downloadedName = '';
  let downloadedText = '';
  let triggerCleanup: (() => void) | null = null;

  const stream = await openOpfsSaveStream('tx-1', 'report.txt', 'text/plain', {
    getRoot: opfs.getRoot,
    onDownload: (blob, name, onCleanup) => {
      downloadedName = name;
      triggerCleanup = onCleanup;
      void blob.text().then((t) => {
        downloadedText = t;
      });
    },
  });

  assert.ok(stream);
  await stream.write(new TextEncoder().encode('hello '));
  await stream.write(new TextEncoder().encode('world'));
  await stream.close();
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(downloadedName, 'report.txt');
  assert.equal(downloadedText, 'hello world');
  assert.equal(opfs.dirs.get('temp-file-transfer-downloads')?.has('tx-1'), true);

  triggerCleanup?.();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(opfs.dirs.get('temp-file-transfer-downloads')?.has('tx-1'), false);
});

test('openOpfsSaveStream abort removes partial temp file and cleanupOpfsTempFiles clears directory', async () => {
  const opfs = createMockOpfs();
  const stream = await openOpfsSaveStream('tx-2', 'big.bin', 'application/octet-stream', {
    getRoot: opfs.getRoot,
    onDownload: () => {},
  });

  assert.ok(stream);
  await stream.write(new Uint8Array([1, 2, 3]));
  await stream.abort?.();
  assert.equal(opfs.dirs.get('temp-file-transfer-downloads')?.has('tx-2'), false);

  await openOpfsSaveStream('tx-leftover', 'old.bin', 'application/octet-stream', {
    getRoot: opfs.getRoot,
    onDownload: () => {},
  });
  assert.equal(opfs.dirs.has('temp-file-transfer-downloads'), true);

  await cleanupOpfsTempFiles(opfs.getRoot);
  assert.equal(opfs.dirs.has('temp-file-transfer-downloads'), false);
});
