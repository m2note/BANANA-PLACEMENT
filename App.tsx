import React, { useState, useRef } from 'react';
import Editor from './components/Editor';
import Controls from './components/Controls';
import UploadZone from './components/UploadZone';
import { BananaIcon, CloseIcon } from './components/Icons';
import type { EditorHandles } from './components/Editor';
import { editImage } from './services/geminiService';

// Helper function to load an image from a data URL
const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
};

const ensureAspectRatio = async (base64Image: string): Promise<string> => {
    const TARGET_ASPECT_RATIO = 9 / 16;
    const img = await loadImage(base64Image);
    const { naturalWidth, naturalHeight } = img;
    const currentAspectRatio = naturalWidth / naturalHeight;

    // Epsilon for float comparison
    if (Math.abs(currentAspectRatio - TARGET_ASPECT_RATIO) < 0.01) {
        return base64Image;
    }

    let canvasWidth, canvasHeight;

    if (currentAspectRatio > TARGET_ASPECT_RATIO) {
        // Image is wider than 9:16. Add padding top/bottom.
        canvasWidth = naturalWidth;
        canvasHeight = Math.round(naturalWidth / TARGET_ASPECT_RATIO);
    } else {
        // Image is taller/thinner than 9:16. Add padding left/right.
        canvasHeight = naturalHeight;
        canvasWidth = Math.round(naturalHeight * TARGET_ASPECT_RATIO);
    }

    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Could not get canvas context");

    // Fill background with black
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Center the original image on the new canvas
    const drawX = (canvasWidth - naturalWidth) / 2;
    const drawY = (canvasHeight - naturalHeight) / 2;
    
    ctx.drawImage(img, drawX, drawY, naturalWidth, naturalHeight);

    return canvas.toDataURL('image/png');
};


const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [productImages, setProductImages] = useState<(string | null)[]>([null, null]);
  const [prompt, setPrompt] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const editorRef = useRef<EditorHandles>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const productFileInputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      if (typeof reader.result === 'string') {
        try {
          const paddedImage = await ensureAspectRatio(reader.result);
          setImage(paddedImage);
          setGeneratedImage(null);
          setError(null);
          setProductImages([null, null]); // Reset products when main image changes
        } catch (e) {
          const message = e instanceof Error ? e.message : 'Failed to process image.';
          setError(`Error processing image: ${message}`);
          console.error(e);
        }
      }
    };
    reader.readAsDataURL(file);
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageUpload(e.target.files[0]);
    }
  };
  
  const handleProductFileChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = async () => {
        if (typeof reader.result === 'string') {
            try {
              const paddedImage = await ensureAspectRatio(reader.result);
              const newProductImages = [...productImages];
              newProductImages[index] = paddedImage;
              setProductImages(newProductImages);
            } catch (e) {
                const message = e instanceof Error ? e.message : 'Failed to process product image.';
                setError(`Error processing product image: ${message}`);
                console.error(e);
            }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleProductUploadClick = (index: number) => {
    productFileInputRefs[index].current?.click();
  };
  
  const handleRemoveProductImage = (index: number) => {
    const newProductImages = [...productImages];
    newProductImages[index] = null;
    setProductImages(newProductImages);
  };

  const handleGenerate = async () => {
    if (!image || !editorRef.current) return;

    const maskDataUrl = editorRef.current.getMask();
    if (!maskDataUrl) {
      setError("Please draw a mask on the image before generating.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const result = await editImage(image, maskDataUrl, prompt, productImages);
      setGeneratedImage(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = 'generated-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-black text-white min-h-screen flex flex-col font-sans">
      <header className="flex justify-between items-center p-4 border-b border-gray-800">
        <div className="flex items-center gap-2 bg-gray-800 px-4 py-2 rounded-lg">
          <BananaIcon className="w-5 h-5 text-lime-400" />
          <span className="font-semibold">Banana Placement</span>
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
        <button className="p-2 rounded-full bg-gray-800 hover:bg-gray-700">
          <CloseIcon className="w-6 h-6" />
        </button>
      </header>
      
      <main className="flex-grow flex flex-col md:flex-row p-4 gap-4 overflow-hidden">
        {!image ? (
            <UploadZone onUploadClick={handleUploadClick} />
        ) : (
          <>
            <div className="flex-grow flex items-center justify-center relative bg-dots">
                <Editor
                  ref={editorRef}
                  image={generatedImage || image}
                />
            </div>
            
            <div className="w-full md:w-96 bg-gray-900 rounded-2xl p-6 flex flex-col gap-4 flex-shrink-0">
              <Controls
                  productImages={productImages}
                  onAddProductClick={handleProductUploadClick}
                  onRemoveProduct={handleRemoveProductImage}
                  prompt={prompt}
                  onPromptChange={setPrompt}
                  onGenerate={handleGenerate}
                  onDownload={handleDownload}
                  isLoading={isLoading}
                  isImageLoaded={!!image}
                  isGeneratedImageAvailable={!!generatedImage}
                  onChangeImageClick={handleUploadClick}
              />
              {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
            </div>
          </>
        )}
      </main>
      
      <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/png, image/jpeg, image/webp"
        />
        <input type="file" ref={productFileInputRefs[0]} onChange={(e) => handleProductFileChange(e, 0)} className="hidden" accept="image/png, image/jpeg, image/webp" />
        <input type="file" ref={productFileInputRefs[1]} onChange={(e) => handleProductFileChange(e, 1)} className="hidden" accept="image/png, image/jpeg, image/webp" />

      <style>{`
        .bg-dots {
          background-image: radial-gradient(circle at 1px 1px, rgba(255,255,255,0.1) 1px, transparent 0);
          background-size: 20px 20px;
        }
      `}</style>
    </div>
  );
};

export default App;
