'use client';

import { useEffect, useRef, useState } from 'react';

interface ConvertedImage {
  url: string;
  size: number;
  width: number;
  height: number;
  filename: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PngToJpgTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [quality, setQuality] = useState<number>(85);
  const [converted, setConverted] = useState<ConvertedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (converted?.url) URL.revokeObjectURL(converted.url);
    };
  }, [converted]);

  const convertWithQuality = (img: HTMLImageElement, file: File, q: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Canvas 2D context is not available in this browser.');
      return;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Failed to encode JPG image.');
          return;
        }
        const nextUrl = URL.createObjectURL(blob);
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'converted';
        setConverted((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            url: nextUrl,
            size: blob.size,
            width: img.naturalWidth,
            height: img.naturalHeight,
            filename: `${baseName}.jpg`,
          };
        });
      },
      'image/jpeg',
      q / 100
    );
  };

  const handleFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid PNG or image file.');
      return;
    }
    setError(null);
    setSourceFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceImg(img);
        convertWithQuality(img, file, quality);
      };
      img.onerror = () => setError('Could not decode that image file.');
      img.src = String(reader.result);
    };
    reader.onerror = () => setError('Failed to read the selected file.');
    reader.readAsDataURL(file);
  };

  const handleQualityChange = (nextQ: number) => {
    setQuality(nextQ);
    if (sourceImg && sourceFile) {
      convertWithQuality(sourceImg, sourceFile, nextQ);
    }
  };

  const savingsPct =
    sourceFile && converted && sourceFile.size > 0
      ? (((sourceFile.size - converted.size) / sourceFile.size) * 100).toFixed(1)
      : null;

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragging
            ? 'border-emerald-400 bg-emerald-500/10'
            : 'border-slate-700 bg-slate-900/50 hover:border-emerald-500/50 hover:bg-slate-900/80'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
          ↑
        </div>
        <p className="text-sm font-medium text-white">
          {sourceFile ? sourceFile.name : 'Click or drop a PNG image here'}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Converted locally in your browser with white transparency fill
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-1 items-center gap-3 min-w-[200px]">
          <label htmlFor="jpg-quality" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            JPEG Quality
          </label>
          <input
            id="jpg-quality"
            type="range"
            min={10}
            max={100}
            step={1}
            value={quality}
            onChange={(e) => handleQualityChange(Number(e.target.value))}
            className="flex-1 accent-emerald-500"
          />
          <span className="font-code w-10 text-right text-sm font-semibold text-emerald-300">
            {quality}%
          </span>
        </div>

        {converted && (
          <a
            href={converted.url}
            download={converted.filename}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Download JPG
          </a>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {converted && sourceFile && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              Dimensions:{' '}
              <strong className="text-white">
                {converted.width} × {converted.height}
              </strong>
            </span>
            <span>
              {formatBytes(sourceFile.size)} →{' '}
              <strong className="text-emerald-300">{formatBytes(converted.size)}</strong>
              {savingsPct !== null && (
                <span className="ml-1.5 text-slate-400">
                  ({Number(savingsPct) >= 0 ? `-${savingsPct}%` : `+${Math.abs(Number(savingsPct))}%`})
                </span>
              )}
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={converted.url}
              alt="Converted JPG preview"
              className="mx-auto max-h-80 w-auto rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
