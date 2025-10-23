import React, { useState, useRef, useImperativeHandle, forwardRef, useEffect, useCallback } from 'react';
import { BrushIcon, EraserIcon, HandIcon, UndoIcon, RedoIcon } from './Icons';
import type { Tool } from '../types';

interface EditorProps {
  image: string;
}

export interface EditorHandles {
  getMask: () => string | null;
}

const MASK_COLOR = 'rgba(163, 230, 53, 0.5)';

const Editor = forwardRef<EditorHandles, EditorProps>(({ image }, ref) => {
  const [activeTool, setActiveTool] = useState<Tool>('brush');
  const [brushSize, setBrushSize] = useState(40);
  const [canvasSize, setCanvasSize] = useState<{width: number, height: number} | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const isDrawing = useRef(false);
  const hasDrawn = useRef(false);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const history = useRef<ImageData[]>([]);
  const historyIndex = useRef(-1);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);
  
  const saveState = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    if (historyIndex.current < history.current.length - 1) {
        history.current.splice(historyIndex.current + 1);
    }
    history.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    historyIndex.current = history.current.length - 1;
  }, []);

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const canvas = canvasRef.current;
    const container = canvasContainerRef.current;
    if (!img || !canvas || !container) return;

    imageRef.current = img;
    
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const imgAspectRatio = img.naturalWidth / img.naturalHeight;
    const containerAspectRatio = containerWidth / containerHeight;

    let canvasWidth, canvasHeight;
    if (imgAspectRatio > containerAspectRatio) {
        canvasWidth = containerWidth;
        canvasHeight = containerWidth / imgAspectRatio;
    } else {
        canvasHeight = containerHeight;
        canvasWidth = containerHeight * imgAspectRatio;
    }
    
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    setCanvasSize({ width: canvasWidth, height: canvasHeight });

    // Clear previous drawings and history
    clearCanvas();
    history.current = [];
    historyIndex.current = -1;
    hasDrawn.current = false;
    saveState(); // Save the initial blank state for undo
  }, [clearCanvas, saveState]);

  useEffect(() => {
    if (!image) {
        clearCanvas();
        setCanvasSize(null);
        history.current = [];
        historyIndex.current = -1;
        hasDrawn.current = false;
    }
  }, [image, clearCanvas]);

  const undo = useCallback(() => {
    if (historyIndex.current > 0) {
        historyIndex.current--;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx && canvas) {
            ctx.putImageData(history.current[historyIndex.current], 0, 0);
        }
    } else if (historyIndex.current === 0) {
        historyIndex.current--;
        clearCanvas();
    }
  }, [clearCanvas]);
  
  const redo = useCallback(() => {
    if (historyIndex.current < history.current.length - 1) {
        historyIndex.current++;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
            ctx.putImageData(history.current[historyIndex.current], 0, 0);
        }
    }
  }, []);

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || activeTool === 'pan') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    hasDrawn.current = true;
    
    const { x, y } = getMousePos(e);
    
    if (activeTool === 'brush') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = MASK_COLOR;
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool === 'pan') return;
    isDrawing.current = true;
    draw(e);
  };

  const stopDrawing = () => {
    if(isDrawing.current) {
        saveState();
    }
    isDrawing.current = false;
  };

  useImperativeHandle(ref, () => ({
    getMask: () => {
      if (!canvasRef.current || !hasDrawn.current) return null;
      return canvasRef.current.toDataURL('image/png');
    },
  }));

  const ToolButton = ({ tool, Icon }: { tool: Tool; Icon: React.ElementType }) => (
    <button
      onClick={() => setActiveTool(tool)}
      className={`p-3 rounded-xl ${activeTool === tool ? 'bg-lime-400 text-black' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
      aria-label={`Select ${tool} tool`}
    >
      <Icon className="w-6 h-6" />
    </button>
  );

  return (
    <div className="w-full h-full flex items-center justify-center gap-4">
      <div className="flex flex-col gap-2 bg-gray-900 p-2 rounded-2xl">
        <ToolButton tool="brush" Icon={BrushIcon} />
        <ToolButton tool="eraser" Icon={EraserIcon} />
        <ToolButton tool="pan" Icon={HandIcon} />
        <hr className="border-gray-700 my-2" />
        <button onClick={undo} className="p-3 rounded-xl bg-gray-800 text-white hover:bg-gray-700 disabled:opacity-50" disabled={historyIndex.current < 0} aria-label="Undo">
          <UndoIcon className="w-6 h-6" />
        </button>
        <button onClick={redo} className="p-3 rounded-xl bg-gray-800 text-white hover:bg-gray-700 disabled:opacity-50" disabled={historyIndex.current >= history.current.length - 1} aria-label="Redo">
          <RedoIcon className="w-6 h-6" />
        </button>
        {(activeTool === 'brush' || activeTool === 'eraser') && (
            <>
                <hr className="border-gray-700 my-2" />
                <div className="p-2 text-center text-white">
                    <label htmlFor="brush-size" className="text-xs text-gray-400 mb-2 block">
                        Size: {brushSize}
                    </label>
                    <input
                        id="brush-size"
                        type="range"
                        min="10"
                        max="100"
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-lime-400"
                    />
                </div>
            </>
        )}
      </div>

      <div ref={canvasContainerRef} className="flex-grow h-full flex items-center justify-center">
        <div 
          className="relative"
          style={canvasSize ? { width: canvasSize.width, height: canvasSize.height } : { width: '512px', height: '512px' }}
        >
            <img
              src={image}
              alt="Upload"
              onLoad={handleImageLoad}
              className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
            />
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full"
            style={{ cursor: activeTool === 'pan' ? 'grab' : 'crosshair' }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
          />
        </div>
      </div>
    </div>
  );
});

export default Editor;