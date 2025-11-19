'use client';

import React from 'react';
import {
    SortableContext,
    rectSortingStrategy,
} from '@dnd-kit/sortable';
import { PdfPage } from '../lib/pdf-utils';
import { SortablePage } from './SortablePage';
import { useDroppable } from '@dnd-kit/core';
import { clsx } from 'clsx';

interface PageGridProps {
    id: string;
    pages: PdfPage[];
    onRotate: (id: string) => void;
    onDelete: (id: string) => void;
    className?: string;
}

export function PageGrid({ id, pages, onRotate, onDelete, className }: PageGridProps) {
    const { setNodeRef } = useDroppable({ id });

    return (
        <SortableContext id={id} items={pages.map((p) => p.id)} strategy={rectSortingStrategy}>
            <div
                ref={setNodeRef}
                className={clsx(
                    "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4 min-h-[200px]",
                    className
                )}
            >
                {pages.map((page, index) => (
                    <SortablePage
                        key={page.id}
                        page={page}
                        index={index}
                        onRotate={onRotate}
                        onDelete={onDelete}
                    />
                ))}
                {pages.length === 0 && (
                    <div className="col-span-full flex items-center justify-center text-gray-400 text-sm italic border-2 border-dashed border-gray-200 rounded-lg h-32">
                        Drop pages here
                    </div>
                )}
            </div>
        </SortableContext>
    );
}
