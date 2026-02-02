import { useState, useRef, useEffect } from 'react';
import { Upload, FileDown, Archive, FileText, Save, FolderOpen, Trash2, Folder } from 'lucide-react';
import { ScreenshotItem } from '@/app/components/ScreenshotItem';
import { Settings } from '@/app/components/Settings';
import { exportToPDF, exportToZip, exportToMarkdown } from '@/app/utils/exportUtils';

interface Screenshot {
  id: string;
  file?: File;
  fileName: string;
  preview: string;
  note: string;
}

interface SavedData {
  screenshots: Array<{
    id: string;
    fileName: string;
    preview: string;
    note: string;
  }>;
  imagePath: string;
  imageWidth: number;
  savedAt: string;
}

const DATA_FILENAME = 'dokumentation.json';
const DB_NAME = 'screenshot-dokumentation-db';
const STORE_NAME = 'directory-handle';

// IndexedDB helpers for storing directory handle
async function storeDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(handle, 'handle');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
  });
}

async function getStoredDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORE_NAME, 'readonly');
      const getRequest = tx.objectStore(STORE_NAME).get('handle');
      getRequest.onsuccess = () => resolve(getRequest.result || null);
      getRequest.onerror = () => reject(getRequest.error);
    };
  });
}

export default function App() {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [imagePath, setImagePath] = useState('/Users/cb/Documents/Dev/FysioDK/design_inspiration/');
  const [imageWidth, setImageWidth] = useState(300);
  const [isExporting, setIsExporting] = useState(false);
  const [dataFolderName, setDataFolderName] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const directoryHandleRef = useRef<FileSystemDirectoryHandle | null>(null);

  // Try to restore directory handle on mount
  useEffect(() => {
    async function restoreHandle() {
      try {
        const handle = await getStoredDirectoryHandle();
        if (handle) {
          // Verify we still have permission
          const permission = await handle.queryPermission({ mode: 'readwrite' });
          if (permission === 'granted') {
            directoryHandleRef.current = handle;
            setDataFolderName(handle.name);
            // Auto-load data
            await loadDataFromFolder(handle);
          }
        }
      } catch (error) {
        console.error('Kunne ikke gendanne mappe-adgang:', error);
      }
    }
    restoreHandle();
  }, []);

  const selectDataFolder = async (): Promise<FileSystemDirectoryHandle | null> => {
    try {
      const handle = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'documents',
      });
      directoryHandleRef.current = handle;
      setDataFolderName(handle.name);
      await storeDirectoryHandle(handle);
      return handle;
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Fejl ved valg af mappe:', error);
        alert('Kunne ikke vælge mappe.');
      }
      return null;
    }
  };

  const loadDataFromFolder = async (handle: FileSystemDirectoryHandle) => {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME);
      const file = await fileHandle.getFile();
      const text = await file.text();
      const data: SavedData = JSON.parse(text);

      setScreenshots(data.screenshots.map(s => ({
        ...s,
        file: undefined,
      })));
      setImagePath(data.imagePath);
      setImageWidth(data.imageWidth);
      setLastSaved(data.savedAt);
    } catch (error) {
      if ((error as Error).name !== 'NotFoundError') {
        console.error('Fejl ved indlæsning af data:', error);
      }
      // File doesn't exist yet - that's fine
    }
  };

  const handleSelectFolder = async () => {
    const handle = await selectDataFolder();
    if (handle) {
      await loadDataFromFolder(handle);
    }
  };

  const handleSave = async () => {
    let handle = directoryHandleRef.current;

    if (!handle) {
      handle = await selectDataFolder();
      if (!handle) return;
    }

    // Verify permission
    const permission = await handle.queryPermission({ mode: 'readwrite' });
    if (permission !== 'granted') {
      const requestResult = await handle.requestPermission({ mode: 'readwrite' });
      if (requestResult !== 'granted') {
        alert('Ingen tilladelse til at skrive til mappen.');
        return;
      }
    }

    setIsSaving(true);
    try {
      const data: SavedData = {
        screenshots: screenshots.map(s => ({
          id: s.id,
          fileName: s.fileName,
          preview: s.preview,
          note: s.note,
        })),
        imagePath,
        imageWidth,
        savedAt: new Date().toLocaleString('da-DK'),
      };

      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(data, null, 2));
      await writable.close();

      setLastSaved(data.savedAt);
    } catch (error) {
      console.error('Fejl ved gemning:', error);
      alert('Kunne ikke gemme data.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoad = async () => {
    let handle = directoryHandleRef.current;

    if (!handle) {
      handle = await selectDataFolder();
      if (!handle) return;
    }

    await loadDataFromFolder(handle);
  };

  const handleClearAll = () => {
    if (confirm('Er du sikker på at du vil rydde alle screenshots?')) {
      setScreenshots([]);
      setLastSaved(null);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const preview = e.target?.result as string;
          const newScreenshot: Screenshot = {
            id: `${Date.now()}-${Math.random()}`,
            file,
            fileName: file.name,
            preview,
            note: '',
          };

          setScreenshots((prev) => [...prev, newScreenshot]);
        };
        reader.readAsDataURL(file);
      }
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleNoteChange = (id: string, note: string) => {
    setScreenshots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, note } : s))
    );
  };

  const handleDelete = (id: string) => {
    setScreenshots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleExportPDF = async () => {
    if (screenshots.length === 0) {
      alert('Ingen screenshots at eksportere');
      return;
    }

    setIsExporting(true);
    try {
      await exportToPDF(screenshots);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Fejl ved eksport af PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportZip = async () => {
    if (screenshots.length === 0) {
      alert('Ingen screenshots at eksportere');
      return;
    }

    setIsExporting(true);
    try {
      await exportToZip(screenshots, imagePath);
    } catch (error) {
      console.error('Error exporting ZIP:', error);
      alert('Fejl ved eksport af ZIP');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportMarkdown = () => {
    if (screenshots.length === 0) {
      alert('Ingen screenshots at eksportere');
      return;
    }

    setIsExporting(true);
    try {
      exportToMarkdown(screenshots, imagePath, imageWidth);
    } catch (error) {
      console.error('Error exporting Markdown:', error);
      alert('Fejl ved eksport af Markdown');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <header className="bg-white rounded-lg shadow-sm p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Screenshot Dokumentation
          </h1>
          <p className="text-gray-600">
            Upload iPhone screenshots og tilføj noter til hver. Eksporter som PDF eller ZIP med markdown.
          </p>
        </header>

        {/* Settings */}
        <Settings
          imagePath={imagePath}
          onImagePathChange={setImagePath}
          imageWidth={imageWidth}
          onImageWidthChange={setImageWidth}
        />

        {/* Save/Load Section */}
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={handleSelectFolder}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Folder className="size-4" />
                <span>Vælg mappe</span>
              </button>
              <button
                onClick={handleSave}
                disabled={screenshots.length === 0 || isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Save className="size-4" />
                <span>{isSaving ? 'Gemmer...' : 'Gem'}</span>
              </button>
              <button
                onClick={handleLoad}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <FolderOpen className="size-4" />
                <span>Indlæs</span>
              </button>
              {screenshots.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <Trash2 className="size-4" />
                  <span>Ryd alt</span>
                </button>
              )}
            </div>
            <div className="text-sm text-gray-500 flex flex-col items-end gap-1">
              {dataFolderName && (
                <span>Mappe: <span className="font-medium">{dataFolderName}/</span></span>
              )}
              {lastSaved && (
                <span>Sidst gemt: <span className="font-medium">{lastSaved}</span></span>
              )}
            </div>
          </div>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-gray-300 rounded-lg p-12 hover:border-blue-500 hover:bg-blue-50 transition-colors flex flex-col items-center gap-4"
          >
            <Upload className="size-12 text-gray-400" />
            <div className="text-center">
              <p className="text-lg font-medium text-gray-900">
                Upload Screenshots
              </p>
              <p className="text-sm text-gray-500">
                Klik for at vælge filer eller træk og slip
              </p>
            </div>
          </button>
        </div>

        {/* Export Buttons */}
        {screenshots.length > 0 && (
          <div className="flex gap-4 flex-wrap">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              <FileDown className="size-5" />
              <span>Eksporter som PDF</span>
            </button>
            <button
              onClick={handleExportMarkdown}
              disabled={isExporting}
              className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              <FileText className="size-5" />
              <span>Eksporter som Markdown</span>
            </button>
            <button
              onClick={handleExportZip}
              disabled={isExporting}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              <Archive className="size-5" />
              <span>Eksporter som ZIP (Markdown + Billeder)</span>
            </button>
          </div>
        )}

        {/* Screenshots List */}
        <div className="space-y-6">
          {screenshots.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <p className="text-gray-500">
                Ingen screenshots uploaded endnu. Upload dine første screenshots for at komme i gang.
              </p>
            </div>
          ) : (
            screenshots.map((screenshot) => (
              <ScreenshotItem
                key={screenshot.id}
                screenshot={screenshot}
                onNoteChange={handleNoteChange}
                onDelete={handleDelete}
                imageWidth={imageWidth}
              />
            ))
          )}
        </div>

        {/* Footer */}
        {screenshots.length > 0 && (
          <div className="text-center py-6 text-sm text-gray-500">
            {screenshots.length} screenshot{screenshots.length !== 1 ? 's' : ''} uploaded
          </div>
        )}
      </div>
    </div>
  );
}