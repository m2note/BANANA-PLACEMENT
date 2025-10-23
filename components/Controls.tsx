import React from 'react';
import { AddProductIcon, AutoIcon, DownloadIcon, SpinnerIcon, CloseIcon, ImageIcon } from './Icons';

interface ControlsProps {
  productImages: (string | null)[];
  onAddProductClick: (index: number) => void;
  onRemoveProduct: (index: number) => void;
  onChangeImageClick: () => void;
  prompt: string;
  onPromptChange: (prompt: string) => void;
  onGenerate: () => void;
  onDownload: () => void;
  isLoading: boolean;
  isImageLoaded: boolean;
  isGeneratedImageAvailable: boolean;
}

const ProductSlot: React.FC<{
  image: string | null;
  onUpload: () => void;
  onRemove: () => void;
  label: string;
}> = ({ image, onUpload, onRemove, label }) => {
  if (image) {
    return (
      <div className="relative aspect-square w-full">
        <img src={image} alt={label} className="rounded-lg object-cover w-full h-full" />
        <button
          onClick={onRemove}
          className="absolute top-1 right-1 bg-black/50 rounded-full p-1 hover:bg-black/80"
          aria-label={`Remove ${label}`}
        >
          <CloseIcon className="w-4 h-4 text-white" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onUpload}
      className="bg-gray-800 hover:bg-gray-700 text-white rounded-lg p-4 flex flex-col items-center justify-center gap-2 aspect-square transition-colors border-2 border-dashed border-gray-700"
      aria-label={`Add ${label}`}
    >
      <AddProductIcon className="w-8 h-8 text-gray-500" />
      <span className="text-gray-400">{label}</span>
    </button>
  );
};


const Controls: React.FC<ControlsProps> = ({
  productImages,
  onAddProductClick,
  onRemoveProduct,
  onChangeImageClick,
  prompt,
  onPromptChange,
  onGenerate,
  onDownload,
  isLoading,
  isImageLoaded,
  isGeneratedImageAvailable
}) => {

  return (
    <div className="flex flex-col h-full">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <ProductSlot
          image={productImages[0]}
          onUpload={() => onAddProductClick(0)}
          onRemove={() => onRemoveProduct(0)}
          label="Product 1"
        />
        <ProductSlot
          image={productImages[1]}
          onUpload={() => onAddProductClick(1)}
          onRemove={() => onRemoveProduct(1)}
          label="Product 2"
        />
      </div>
      
      <button 
        onClick={onChangeImageClick}
        className="bg-gray-800 hover:bg-gray-700 text-white rounded-lg p-3 flex items-center justify-center gap-2 w-full mb-4"
        aria-label="Change main image"
      >
        <ImageIcon className="w-5 h-5"/>
        <span>Change Image</span>
      </button>

      <p className="text-gray-400 text-sm mb-2">Draw a mask, upload product(s), and enter a prompt...</p>
      
      <textarea
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        placeholder="A product shot on a wooden table..."
        className="bg-gray-800 text-white rounded-lg p-3 w-full h-24 resize-none focus:outline-none focus:ring-2 focus:ring-lime-400 mb-4"
        disabled={!isImageLoaded}
        aria-label="Prompt for image generation"
      />

      <button className="bg-gray-800 hover:bg-gray-700 text-white rounded-lg p-3 flex items-center justify-center gap-2 w-full mb-4">
        <AutoIcon className="w-5 h-5"/>
        <span>Auto</span>
      </button>

      <div className="flex items-center gap-4 mt-auto">
        <button
          onClick={onGenerate}
          disabled={isLoading || !isImageLoaded}
          className="flex-grow bg-lime-400 text-black font-bold rounded-lg p-4 flex items-center justify-center gap-2 disabled:bg-gray-500 disabled:cursor-not-allowed hover:bg-lime-300 transition-colors"
          aria-label="Generate new image"
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="w-6 h-6 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            'Generate'
          )}
        </button>
        <button
          onClick={onDownload}
          disabled={!isGeneratedImageAvailable}
          className="bg-gray-800 text-white rounded-lg p-4 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700"
          aria-label="Download generated image"
        >
          <DownloadIcon className="w-6 h-6"/>
        </button>
      </div>
    </div>
  );
};

export default Controls;