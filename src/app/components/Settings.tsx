import { Settings as SettingsIcon } from 'lucide-react';
import { useState } from 'react';

interface SettingsProps {
	imagePath: string;
	onImagePathChange: (path: string) => void;
	imageWidth: number;
	onImageWidthChange: (width: number) => void;
}

export function Settings({ imagePath, onImagePathChange, imageWidth, onImageWidthChange }: SettingsProps) {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<div className="w-full">
			<button
				className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900"
				onClick={() => setIsOpen(!isOpen)}
			>
				<SettingsIcon className="w-4 h-4" />
				Indstillinger
			</button>

			{isOpen && (
				<div className="mt-4 space-y-4 pb-4 border-b border-gray-200">
					<div>
						<label htmlFor="imagePath" className="block text-sm text-gray-700 mb-1">
							Billedsti
						</label>
						<input
							id="imagePath"
							type="text"
							value={imagePath}
							onChange={(e) => onImagePathChange(e.target.value)}
							placeholder="/Users/cb/Documents/Dev/FysioDK/design_inspiration/"
							className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
						<p className="mt-1 text-xs text-gray-500">
							Denne path bruges i markdown eksport som prefix til billeder
						</p>
					</div>

					<div>
						<label htmlFor="imageWidth" className="block text-sm text-gray-700 mb-1">
							Billedbredde i Markdown (pixels)
						</label>
						<input
							id="imageWidth"
							type="number"
							value={imageWidth}
							onChange={(e) => onImageWidthChange(Number(e.target.value))}
							min="100"
							max="2000"
							step="50"
							placeholder="200"
							className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
						<p className="mt-1 text-xs text-gray-500">
							Bruges til at nedskalere billeder i markdown preview
						</p>
					</div>
				</div>
			)}
		</div>
	);
}