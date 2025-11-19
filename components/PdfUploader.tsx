'use client';

import React, { useCallback, useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

interface PdfUploaderProps {
    onFileSelect: (file: File) => void;
    isProcessing: boolean;
}

export function PdfUploader({ onFileSelect, isProcessing }: PdfUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);

            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0 && files[0].type === 'application/pdf') {
                onFileSelect(files[0]);
            }
        },
        [onFileSelect]
    );

    const handleFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const files = e.target.files;
            if (files && files.length > 0 && files[0].type === 'application/pdf') {
                onFileSelect(files[0]);
            }
        },
        [onFileSelect]
    );

    return (
        <div
            className={clsx(
                'relative flex flex-col items-center justify-center w-full max-w-2xl p-12 border-2 border-dashed rounded-xl transition-all duration-200 ease-in-out',
                isDragging
                    ? 'border-blue-500 bg-blue-50/50 scale-[1.02]'
                    : 'border-gray-300 hover:border-gray-400 bg-white/50',
                isProcessing && 'opacity-50 pointer-events-none'
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-blue-100 rounded-full text-blue-600">
                    {isProcessing ? (
                        <Loader2 className="w-8 h-8 animate-spin" />
                    ) : (
                        <Upload className="w-8 h-8" />
                    )}
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-gray-900">
                        {isProcessing ? 'Processing PDF...' : 'Upload your PDF'}
                    </h3>
                    <p className="text-sm text-gray-500 max-w-sm">
                        Drag and drop your PDF file here, or click to browse.
                        <br />
                        We'll process it locally in your browser.
                    </p>
                </div>
                <label className="relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-medium text-white transition-colors bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer">
                    <span>Select PDF File</span>
                    <input
                        type="file"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        accept="application/pdf"
                        onChange={handleFileInput}
                        disabled={isProcessing}
                    />
                </label>
            </div>
        </div>
    );
}
