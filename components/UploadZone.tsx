import React from 'react';
import { AddProductIcon } from './Icons';

interface UploadZoneProps {
  onUploadClick: () => void;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onUploadClick }) => {
  return (
    <div
      onClick={onUploadClick}
      className="flex-grow flex flex-col items-center justify-center bg-gray-900 border-2 border-dashed border-gray-700 rounded-2xl cursor-pointer hover:bg-gray-800/50 transition-colors"
      aria-label="Upload image"
    >
      <AddProductIcon className="w-16 h-16 text-gray-500 mb-4" />
      <h2 className="text-xl font-bold text-white">Upload an image</h2>
      <p className="text-gray-400">Click here to select a file to get started.</p>
    </div>
  );
};

export default UploadZone;