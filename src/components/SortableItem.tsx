'use client';

import React from 'react';
import { ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { SurveyItem } from '@/types';

interface SortableItemProps {
    item: SurveyItem;
    index: number;
    initialIndex: number;
    totalItems: number;
    onMoveUp: (index: number) => void;
    onMoveDown: (index: number) => void;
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
    initialIndex,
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

    const [isDraggedOver, setIsDraggedOver] = React.useState(false);

    // Color palette for varied item backgrounds
    const colorPalette = [
        "bg-pink-100",
        "bg-blue-100",
        "bg-yellow-100",
        "bg-purple-100",
        "bg-green-100",
        "bg-orange-100",
        "bg-cyan-100",
        "bg-rose-100",
        "bg-indigo-100",
        "bg-lime-100",
    ];

    let statusColor = "bg-white border-black";
    let statusIcon = null;

    if (isResultMode && correctIndex !== undefined) {
        if (index === correctIndex) {
            statusColor = "bg-green-100 border-black";
            statusIcon = <span className="text-green-700 font-bold font-pixel text-xs">✓ CORRECT</span>;
        } else {
            statusColor = "bg-red-100 border-black";
            statusIcon = <span className="text-red-600 font-bold font-pixel text-xs">REAL: #{correctIndex + 1}</span>;
        }
    } else {
        // Assign varied colors during gameplay (not in result mode)
        statusColor = `${colorPalette[initialIndex % colorPalette.length]} border-black`;
    }

    const handleDragStartInternal = (e: React.DragEvent<HTMLDivElement>) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(e, index);

        const target = e.target as HTMLElement;
        setTimeout(() => {
            target.classList.add('opacity-50');
        }, 0);
    };

    const handleDragEnterInternal = (e: React.DragEvent<HTMLDivElement>) => {
        setIsDraggedOver(true);
        onDragEnter(e, index);
    };

    const handleDragLeaveInternal = (e: React.DragEvent<HTMLDivElement>) => {
        setIsDraggedOver(false);
    };

    const handleDragEndInternal = (e: React.DragEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement;
        target.classList.remove('opacity-50');
        setIsDraggedOver(false);
        onDragEnd(e);
    };

    return (
        <div
            draggable={!isResultMode}
            onDragStart={!isResultMode ? handleDragStartInternal : undefined}
            onDragEnter={!isResultMode ? handleDragEnterInternal : undefined}
            onDragLeave={!isResultMode ? handleDragLeaveInternal : undefined}
            onDragEnd={!isResultMode ? handleDragEndInternal : undefined}
            onDragOver={!isResultMode ? onDragOver : undefined}
            className={`
        relative flex items-center p-4 mb-3 pixel-border transition-all duration-200
        ${statusColor}
        ${!isResultMode ? 'cursor-grab active:cursor-grabbing hover:border-yellow-50' : ''}
        ${isDraggedOver && !isResultMode ? 'bg-indigo-100' : ''}
      `}
        >
            <div className="flex-shrink-0 w-10 h-10 border-2 border-black bg-gray-200 flex items-center justify-center font-bold text-black mr-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                {!isResultMode ? (
                    <GripVertical className="text-black" size={20} />
                ) : (
                    <span className="font-pixel text-md">#{index + 1}</span>
                )}
            </div>

            <div className="flex-grow select-none">
                <h3 className="font-bold text-black text-xl font-retro uppercase tracking-wide">{item.label}</h3>
                {isResultMode && (
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-white font-mono font-bold bg-blue-600 px-2 py-0.5 text-md border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            {item.displayValue}
                        </span>
                        {statusIcon}
                    </div>
                )}
            </div>

            {!isResultMode && (
                <div className="flex flex-col gap-1 ml-2 pl-2 border-l-2 border-black">
                    <button
                        onClick={() => onMoveUp(index)}
                        disabled={index === 0}
                        className="p-1 text-black hover:bg-yellow-200 border-2 border-transparent hover:border-black disabled:opacity-20"
                        aria-label="Move up"
                    >
                        <ArrowUp size={20} />
                    </button>
                    <button
                        onClick={() => onMoveDown(index)}
                        disabled={index === totalItems - 1}
                        className="p-1 text-black hover:bg-yellow-200 border-2 border-transparent hover:border-black disabled:opacity-20"
                        aria-label="Move down"
                    >
                        <ArrowDown size={20} />
                    </button>
                </div>
            )}
        </div>
    );
};
