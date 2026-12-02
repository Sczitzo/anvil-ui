import * as React from "react";
import { Badge } from "./badge";
import { Button } from "./button";

export interface DropzoneFileItem {
  id: string;
  name: string;
  sizeBytes: number;
  file?: File;
}

export type QueuedFileItem = DropzoneFileItem;

export interface DropzonePreset {
  label: string;
  name: string;
  sizeBytes: number;
}

export interface FileDropzoneProps {
  id?: string;
  label?: string;
  acceptedExtensions?: string[];
  maxBytes?: number;
  initialFiles?: DropzoneFileItem[];
  demoPresets?: DropzonePreset[];
  onFilesChange?: (files: DropzoneFileItem[]) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileDropzone({
  id = "rx-dropzone",
  label = "Upload theme or asset bundle",
  acceptedExtensions = [".json", ".css", ".wgsl", ".tsx"],
  maxBytes = 512 * 1024,
  initialFiles = [],
  demoPresets,
  onFilesChange,
}: FileDropzoneProps) {
  const [files, setFiles] = React.useState<DropzoneFileItem[]>(initialFiles);
  const filesRef = React.useRef<DropzoneFileItem[]>(initialFiles);
  const [dragActive, setDragActive] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const dragDepthRef = React.useRef(0);

  const normalizedExts = acceptedExtensions.map((ext) =>
    ext.startsWith(".") ? ext.toLowerCase() : `.${ext.toLowerCase()}`
  );

  const addCandidates = (
    incoming: Array<{ name: string; sizeBytes: number; file?: File }>
  ) => {
    const rejected: string[] = [];
    const accepted: DropzoneFileItem[] = [];

    for (const candidate of incoming) {
      const lower = candidate.name.toLowerCase();
      const validExt =
        normalizedExts.length === 0 ||
        normalizedExts.some((ext) => lower.endsWith(ext));

      if (!validExt) {
        rejected.push(
          `${candidate.name} (unsupported type; expected ${normalizedExts.join(", ")})`
        );
        continue;
      }
      if (candidate.sizeBytes > maxBytes) {
        rejected.push(
          `${candidate.name} (${formatBytes(candidate.sizeBytes)} exceeds ${formatBytes(maxBytes)})`
        );
        continue;
      }
      accepted.push({
        id: `${candidate.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: candidate.name,
        sizeBytes: candidate.sizeBytes,
        file: candidate.file,
      });
    }

    setError(rejected.length > 0 ? rejected.join("; ") : null);

    if (accepted.length > 0) {
      const next = [...filesRef.current, ...accepted];
      filesRef.current = next;
      setFiles(next);
      onFilesChange?.(next);
    }
  };

  const removeFile = (fileId: string) => {
    const next = filesRef.current.filter((f) => f.id !== fileId);
    filesRef.current = next;
    setFiles(next);
    onFilesChange?.(next);
  };

  return (
    <section id={id} className="av-card av-dropzone-card" aria-label={label}>
      <div className="av-card__header">
        <div className="av-row av-row--between">
          <h3 className="av-card__title">{label}</h3>
          <span className="av-hint av-tabular">
            Max {formatBytes(maxBytes)}
          </span>
        </div>
        <p className="av-card__description">
          Accepted formats: {normalizedExts.join(", ")}
        </p>
      </div>
      <div className="av-card__body">
        <div
          className={`av-dropzone__target${
            dragActive ? " av-dropzone__target--active" : ""
          }`}
          onDragEnter={(e) => {
            e.preventDefault();
            dragDepthRef.current += 1;
            setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
            if (dragDepthRef.current === 0) {
              setDragActive(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragDepthRef.current = 0;
            setDragActive(false);
            const dropped = Array.from(e.dataTransfer.files).map((f) => ({
              name: f.name,
              sizeBytes: f.size,
              file: f,
            }));
            if (dropped.length > 0) {
              addCandidates(dropped);
            }
          }}
        >
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="file"
            className="av-sr-only"
            multiple
            accept={normalizedExts.join(",")}
            onChange={(e) => {
              const chosen = Array.from(e.target.files ?? []).map((f) => ({
                name: f.name,
                sizeBytes: f.size,
                file: f,
              }));
              if (chosen.length > 0) {
                addCandidates(chosen);
              }
              e.target.value = "";
            }}
          />
          <span className="av-dropzone__prompt">
            Drop files here or browse from disk
          </span>
          <span className="av-hint">
            Extension &amp; size validation (up to {formatBytes(maxBytes)})
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
        </div>

        {demoPresets && demoPresets.length > 0 ? (
          <div className="av-dropzone__presets">
            {demoPresets.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() =>
                  addCandidates([
                    { name: preset.name, sizeBytes: preset.sizeBytes },
                  ])
                }
              >
                {preset.label}
              </Button>
            ))}
          </div>
        ) : null}

        {error ? (
          <div className="av-dropzone__error" role="alert">
            <Badge variant="danger">Invalid</Badge>
            <span>{error}</span>
          </div>
        ) : null}

        {files.length === 0 ? (
          <div className="av-empty-state">No files queued.</div>
        ) : (
          <ul className="av-dropzone__list" aria-label="Queued files">
            {files.map((item) => (
              <li key={item.id} className="av-dropzone__item">
                <div className="av-dropzone__file-meta">
                  <span className="av-dropzone__file-name">{item.name}</span>
                  <span className="av-hint av-tabular">
                    {formatBytes(item.sizeBytes)}
                  </span>
                </div>
                <div className="av-dropzone__file-actions">
                  <Badge variant="success">Ready</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeFile(item.id)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
