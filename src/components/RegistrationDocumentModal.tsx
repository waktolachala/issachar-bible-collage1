import { Download, FileText, X } from 'lucide-react';

export interface PreviewableDocument {
  title: string;
  fileName: string;
  dataUrl: string;
  mimeType?: string;
}

export function RegistrationDocumentModal({
  doc,
  onClose,
}: {
  doc: PreviewableDocument | null;
  onClose: () => void;
}) {
  if (!doc) return null;

  const isPdf =
    doc.dataUrl.startsWith('data:application/pdf') ||
    (doc.mimeType || '').includes('pdf') ||
    doc.fileName.toLowerCase().endsWith('.pdf');
  const isImage = doc.dataUrl.startsWith('data:image/');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div className="bg-white border border-[#e6d5de] rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#521031] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#f4b41a] shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">{doc.title}</p>
              <p className="text-[11px] text-white/75 truncate font-mono">{doc.fileName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {doc.dataUrl && (
              <a
                href={doc.dataUrl}
                download={doc.fileName || 'ibc-document'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#f4b41a] text-[#2a1f24] text-xs font-bold hover:brightness-95"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="p-1.5 rounded bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#fcf8fa] p-4 flex items-center justify-center min-h-[340px]">
          {isImage ? (
            <img
              src={doc.dataUrl}
              alt={doc.title}
              className="max-w-full max-h-[70vh] object-contain rounded border border-[#e6d5de] bg-white"
            />
          ) : isPdf && doc.dataUrl.startsWith('data:application/pdf;base64,') ? (
            <iframe
              src={doc.dataUrl}
              title={doc.title}
              className="w-full h-[70vh] rounded border border-[#e6d5de] bg-white"
            />
          ) : (
            <div className="text-center space-y-2 p-6 text-xs text-[#5f4b54]">
              <p className="font-bold text-sm text-[#521031]">Document File Attached</p>
              <p>Use the Download button above to inspect {doc.fileName}.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
