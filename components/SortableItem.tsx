import React from 'react';
import { ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { SurveyItem } from '../types';

interface SortableItemProps {
  item: SurveyItem;
  index: number;
  totalItems: number;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  // DnD Props
  onDragStart: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragEnter: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragEnd: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  isResultMode?: boolean;
  correctIndex?: number;
}

export const SortableItem: React.FC<SortableItemProps> = ({ 
  item, 
  index, 
  totalItems, 
  onMoveUp, 
  onMoveDown,
  onDragStart,
  onDragEnter,
  onDragEnd,
  onDragOver,
  isResultMode = false,
  correctIndex
}) => {
  
  let statusColor = "bg-white border-slate-200";
  let statusIcon = null;

  if (isResultMode && correctIndex !== undefined) {
    if (index === correctIndex) {
      statusColor = "bg-green-50 border-green-500";
      statusIcon = <span className="text-green-600 font-bold">✓ Benar</span>;
    } else {
      statusColor = "bg-red-50 border-red-300";
      statusIcon = <span className="text-red-500 font-bold text-sm">Posisi Asli: #{correctIndex + 1}</span>;
    }
  }

  const handleDragStartInternal = (e: React.DragEvent<HTMLDivElement>) => {
    // Required for Firefox
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(e, index);
    
    // Visual tweak during drag
    const target = e.target as HTMLElement;
    setTimeout(() => {
      target.classList.add('opacity-50', 'scale-95');
    }, 0);
  };

  const handleDragEndInternal = (e: React.DragEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    target.classList.remove('opacity-50', 'scale-95');
    onDragEnd(e);
  };

  return (
    <div 
      draggable={!isResultMode}
      onDragStart={!isResultMode ? handleDragStartInternal : undefined}
      onDragEnter={!isResultMode ? (e) => onDragEnter(e, index) : undefined}
      onDragEnd={!isResultMode ? handleDragEndInternal : undefined}
      onDragOver={!isResultMode ? onDragOver : undefined}
      className={`
        relative flex items-center p-4 mb-3 rounded-xl border-2 shadow-sm transition-all duration-200
        ${statusColor}
        ${!isResultMode ? 'cursor-grab active:cursor-grabbing hover:border-indigo-300' : ''}
      `}
    >
      {/* Rank Number or Drag Handle */}
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 mr-4">
        {!isResultMode ? (
          <GripVertical className="text-slate-400" size={20} />
        ) : (
          <span>#{index + 1}</span>
        )}
      </div>

      {/* Content */}
      <div className="flex-grow select-none">
        <h3 className="font-bold text-slate-800 text-lg">{item.label}</h3>
        {isResultMode && (
           <div className="flex items-center gap-2 mt-1">
             <span className="text-indigo-600 font-mono font-bold bg-indigo-50 px-2 py-0.5 rounded text-sm">
               {item.displayValue}
             </span>
             {statusIcon}
           </div>
        )}
      </div>

      {/* Mobile/Accessibility Controls (Still keeping them as DnD can be tricky on some mobile browsers) */}
      {!isResultMode && (
        <div className="flex flex-col gap-1 ml-2 pl-2 border-l border-slate-100">
          <button 
            onClick={() => onMoveUp(index)}
            disabled={index === 0}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg disabled:opacity-20 disabled:hover:bg-transparent"
            aria-label="Move up"
          >
            <ArrowUp size={18} />
          </button>
          <button 
            onClick={() => onMoveDown(index)}
            disabled={index === totalItems - 1}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg disabled:opacity-20 disabled:hover:bg-transparent"
            aria-label="Move down"
          >
            <ArrowDown size={18} />
          </button>
        </div>
      )}
    </div>
  );
};