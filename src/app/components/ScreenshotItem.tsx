import { Trash2 } from 'lucide-react';
import { useState } from 'react';

interface ScreenshotItemProps {
  screenshot: {
    id: string;
    file?: File;
    fileName: string;
    preview: string;
    note: string;
  };
  onNoteChange: (id: string, note: string) => void;
  onDelete: (id: string) => void;
  imageWidth: number;
}

export function ScreenshotItem({ screenshot, onNoteChange, onDelete, imageWidth }: ScreenshotItemProps) {
  const [note, setNote] = useState(screenshot.note);

  const handleNoteChange = (value: string) => {
    setNote(value);
    onNoteChange(screenshot.id, value);
  };

  return (
    <div className="border rounded-lg bg-white shadow-sm overflow-hidden">
      <div className="flex flex-col md:flex-row">
        {/* Screenshot Preview - Left Side */}
        <div className="flex-shrink-0 p-6 border-b md:border-b-0 md:border-r border-gray-200" style={{ width: imageWidth ? `${imageWidth + 48}px` : 'auto' }}>
          <img
            src={screenshot.preview}
            alt={screenshot.fileName}
            style={{ width: `${imageWidth}px` }}
            className="rounded-lg border border-gray-200"
          />
          <p className="text-sm text-gray-600 mt-2 truncate">{screenshot.fileName}</p>
        </div>

        {/* Notes Section - Right Side */}
        <div className="flex flex-col flex-1 p-6">
          <div className="flex items-center justify-between mb-3">
            <label className="font-medium text-gray-900">Noter</label>
            <button
              onClick={() => onDelete(screenshot.id)}
              className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
              title="Slet screenshot"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          <textarea
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder="Skriv her dine kommentarer hvad der er godt ved dette billede og hvad Claude Code skal anvende derfra."
            className="flex-1 min-h-[300px] p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>
      </div>
    </div>
  );
}