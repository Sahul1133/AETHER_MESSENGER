import React, { useRef, useState, useEffect } from 'react';
import { Palette, Share2, Download, Trash2, Edit2, ShieldAlert } from 'lucide-react';
import { WhiteboardLine } from '../types';

interface WhiteboardProps {
  chatId: string;
  userId: string;
  socket: any;
  onShareInChat: (imageUri: string) => void;
  idPrefix: string;
}

export default function Whiteboard({ chatId, userId, socket, onShareInChat, idPrefix }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [color, setColor] = useState('#3b82f6'); // Royal blue
  const [size, setSize] = useState(4);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [isDrawing, setIsDrawing] = useState(false);
  const [lines, setLines] = useState<WhiteboardLine[]>([]);
  const [currentLine, setCurrentLine] = useState<number[]>([]);

  // Setup canvas size dynamically
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    
    // Resize observer to avoid hardcoded innerWidth calculations
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        canvas.width = width || 600;
        canvas.height = height || 400;
        redrawCanvas();
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [lines]);

  // Handle Socket Events for Whiteboard Synchronizations
  useEffect(() => {
    if (!socket) return;

    const handleDrawLine = (payload: { chatId: string; line: WhiteboardLine; senderId: string }) => {
      if (payload.chatId === chatId && payload.senderId !== userId) {
        setLines((prev) => [...prev, payload.line]);
      }
    };

    const handleClear = (payload: { chatId: string; senderId: string }) => {
      if (payload.chatId === chatId && payload.senderId !== userId) {
        setLines([]);
      }
    };

    socket.on('draw-line-received', handleDrawLine);
    socket.on('clear-whiteboard-received', handleClear);

    return () => {
      socket.off('draw-line-received', handleDrawLine);
      socket.off('clear-whiteboard-received', handleClear);
    };
  }, [socket, chatId, userId]);

  // Redraw Canvas Context
  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    lines.forEach((line) => {
      if (line.points.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = line.tool === 'eraser' ? '#0f172a' : line.color; // eraser matches deep background
      ctx.lineWidth = line.size;
      ctx.moveTo(line.points[0], line.points[1]);
      for (let i = 2; i < line.points.length; i += 2) {
        ctx.lineTo(line.points[i], line.points[i + 1]);
      }
      ctx.stroke();
    });

    // Draw active drawing path
    if (isDrawing && currentLine.length >= 2) {
      ctx.beginPath();
      ctx.strokeStyle = tool === 'eraser' ? '#0f172a' : color;
      ctx.lineWidth = size;
      ctx.moveTo(currentLine[0], currentLine[1]);
      for (let i = 2; i < currentLine.length; i += 2) {
        ctx.lineTo(currentLine[i], currentLine[i+1]);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    redrawCanvas();
  }, [lines, currentLine, isDrawing, color, size, tool]);

  // Mouse / Touch Gesture Handlers
  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsDrawing(true);

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    setCurrentLine([x, y]);
  };

  const handleDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    setCurrentLine((prev) => [...prev, x, y]);
  };

  const handleEndDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (currentLine.length >= 4) {
      const newLine: WhiteboardLine = {
        points: currentLine,
        color,
        size,
        tool
      };

      setLines((prev) => [...prev, newLine]);

      // Propagate line back via sockets for real-time collaboration
      if (socket) {
        socket.emit('draw-line', {
          chatId,
          line: newLine,
          senderId: userId
        });
      }
    }
    setCurrentLine([]);
  };

  const clearCanvas = () => {
    setLines([]);
    if (socket) {
      socket.emit('clear-whiteboard', { chatId, senderId: userId });
    }
  };

  // Export whiteboard as a physical image download
  const handleExportLocal = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const image = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `Aether_Whiteboard_${chatId}.png`;
    link.href = image;
    link.click();
  };

  // Publish whiteboard canvas directly into the active chat box
  const handleShareToConversation = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const image = canvas.toDataURL('image/png');
    onShareInChat(image);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden" id={`${idPrefix}-whiteboard-board`}>
      {/* Title block */}
      <div className="flex items-center justify-between p-4 bg-slate-950/40 border-b border-white/5">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Palette className="w-4 h-4 text-pink-400" />
            Co-Sketch Whiteboard
          </h2>
          <p className="text-[10px] text-slate-400">Collaborative zero-lag wireframe sketchpad</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleShareToConversation}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-[11px] font-bold text-white flex items-center gap-1 transition-all cursor-pointer shadow-lg shadow-blue-900/20"
            title="Publish PNG to active conversation"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share in Chat
          </button>
          <button
            onClick={handleExportLocal}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white border border-white/5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PNG
          </button>
          <button
            onClick={clearCanvas}
            className="p-1.5 bg-red-950/50 hover:bg-red-900 text-red-400 border border-red-500/20 rounded-xl transition-all cursor-pointer"
            title="Clean board for all users"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Control Shelf */}
      <div className="p-3 bg-slate-950/20 border-b border-white/5 flex flex-wrap gap-4 items-center justify-between text-xs text-slate-300">
        <div className="flex items-center gap-4">
          <div className="flex bg-slate-950/50 rounded-lg p-0.5 border border-white/5">
            <button
              onClick={() => setTool('pen')}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                tool === 'pen' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pen Tool
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                tool === 'eraser' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Eraser
            </button>
          </div>

          {/* Color Palettes */}
          {tool === 'pen' && (
            <div className="flex items-center gap-1.5">
              {['#3b82f6', '#10b981', '#ef4444', '#eab308', '#ec4899', '#ffffff'].map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    color === c ? 'scale-110 border-white' : 'border-transparent scale-90'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Brush Size Slider */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">Stroke Size: {size}px</span>
          <input
            type="range"
            min={1}
            max={20}
            value={size}
            onChange={(e) => setSize(parseInt(e.target.value))}
            className="w-24 accent-blue-500 rounded bg-slate-800"
          />
        </div>
      </div>

      {/* Main Drawing Area */}
      <div
        ref={containerRef}
        className="flex-1 bg-slate-950 relative overflow-hidden min-h-[300px]"
        style={{ cursor: tool === 'eraser' ? 'cell' : 'crosshair' }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleStartDraw}
          onMouseMove={handleDrawing}
          onMouseUp={handleEndDraw}
          onMouseLeave={handleEndDraw}
          onTouchStart={handleStartDraw}
          onTouchMove={handleDrawing}
          onTouchEnd={handleEndDraw}
          className="absolute inset-0 block w-full h-full touch-none"
        />
      </div>
    </div>
  );
}
