import { ImagePlus, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { validateImageFile } from '../utils/imageUtils';

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  onValidationError: (message: string) => void;
  compact?: boolean;
}

export function UploadDropzone({
  onFileSelected,
  onValidationError,
  compact = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const error = validateImageFile(file);
    if (error) {
      onValidationError(error);
      return;
    }
    onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 ${
        compact ? 'p-6' : 'p-10 sm:p-14'
      } ${
        isDragging
          ? 'border-blue-500 bg-blue-500/10 scale-[1.01]'
          : 'border-slate-300 dark:border-slate-700/80 bg-white/60 dark:bg-[#0d1322]/80 hover:border-blue-500/60 hover:bg-blue-500/5'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 text-blue-500 ring-1 ring-blue-500/25 group-hover:scale-105 transition-transform">
        {isDragging ? <Upload className="h-6 w-6" /> : <ImagePlus className="h-6 w-6" />}
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
        {isDragging ? 'Drop image to load' : 'Drop an image here, or browse'}
      </h3>
      <p className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400 max-w-sm">
        Supports JPG, JPEG, PNG, and WEBP up to 20 MB. Your original image is preserved
        non-destructively.
      </p>

      <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 group-hover:bg-blue-500 transition-colors">
        <Upload className="h-3.5 w-3.5" />
        Browse Files
      </span>
    </div>
  );
}
