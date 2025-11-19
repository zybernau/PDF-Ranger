'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PdfPage } from '../lib/pdf-utils';
import { GripVertical, RotateCw, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';

interface SortablePageProps {
    page: PdfPage;
    index: number;
    onRotate: (id: string) => void;
    onDelete: (id: string) => void;
}

export function SortablePage({ page, index, onRotate, onDelete }: SortablePageProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: page.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={clsx(
                'group relative flex flex-col bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden transition-all duration-200',
                isDragging ? 'opacity-50 scale-105 z-50 shadow-xl ring-2 ring-blue-500' : 'hover:shadow-md hover:border-blue-300'
            )}
        >
            {/* Drag Handle */}
            <div
                {...attributes}
                {...listeners}
                className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur-sm rounded-md shadow-sm opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-opacity z-10"
            >
                <GripVertical className="w-4 h-4 text-gray-500" />
            </div>

            {/* Page Number */}
            <div className="absolute top-2 left-2 px-2 py-1 bg-gray-900/80 backdrop-blur-sm rounded text-xs font-medium text-white z-10">
                Page {index + 1}
            </div>

            {/* Actions Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10 flex justify-center space-x-2">
                <button
                    onClick={(e) => {
                        e.stopPropagation(); // Prevent drag start
                        onRotate(page.id);
                    }}
                    className="p-1.5 bg-white rounded-full hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-colors shadow-sm"
                    title="Rotate 90°"
                >
                    <RotateCw className="w-4 h-4" />
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(page.id);
                    }}
                    className="p-1.5 bg-white rounded-full hover:bg-red-50 text-gray-700 hover:text-red-600 transition-colors shadow-sm"
                    title="Delete Page"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            {/* Thumbnail */}
            <div className="aspect-[1/1.414] w-full bg-gray-100 relative overflow-hidden">
                <img
                    src={page.thumbnailDataUrl}
                    alt={`Page ${index + 1}`}
                    className="w-full h-full object-contain pointer-events-none select-none transition-transform duration-300 ease-in-out"
                    style={{ transform: `rotate(${page.rotation}deg)` }}
                    loading="lazy"
                />
            </div>
        </div>
    );
}
