'use client';

import React, { useState, useCallback } from 'react';
import { PdfUploader } from '@/components/PdfUploader';
import { PageGrid } from '@/components/PageGrid';
import { generatePageThumbnails, PdfPage, saveReorderedPdf } from '@/lib/pdf-utils';
import { Download, RotateCcw, FileText, Plus, Split } from 'lucide-react';
import { clsx } from 'clsx';
import { v4 as uuidv4 } from 'uuid';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
  DropAnimation,
} from '@dnd-kit/core';
import {
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { SortablePage } from '@/components/SortablePage';

const dropAnimation: DropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: '0.5',
      },
    },
  }),
};

export default function Home() {
  const [files, setFiles] = useState<Record<string, File>>({});
  const [mainPages, setMainPages] = useState<PdfPage[]>([]);
  const [splitPages, setSplitPages] = useState<PdfPage[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleFileSelect = async (selectedFile: File) => {
    try {
      setIsProcessing(true);
      const fileId = uuidv4();
      const generatedPages = await generatePageThumbnails(selectedFile, fileId);

      setFiles(prev => ({ ...prev, [fileId]: selectedFile }));
      setMainPages(prev => [...prev, ...generatedPages]);
    } catch (error) {
      console.error('Error processing PDF:', error);
      alert('Failed to process PDF. Please try another file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRotate = useCallback((pageId: string) => {
    const updateRotation = (pages: PdfPage[]) =>
      pages.map(page => page.id === pageId ? { ...page, rotation: (page.rotation + 90) % 360 } : page);

    setMainPages(prev => updateRotation(prev));
    setSplitPages(prev => updateRotation(prev));
  }, []);

  const handleDelete = useCallback((pageId: string) => {
    setMainPages(prev => prev.filter(page => page.id !== pageId));
    setSplitPages(prev => prev.filter(page => page.id !== pageId));
  }, []);

  const handleDownload = async (pagesToSave: PdfPage[], filenamePrefix: string) => {
    if (pagesToSave.length === 0) return;

    try {
      setIsSaving(true);
      const pdfBytes = await saveReorderedPdf(pagesToSave, files);
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filenamePrefix}-${new Date().getTime()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error saving PDF:', error);
      alert('Failed to save PDF.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFiles({});
    setMainPages([]);
    setSplitPages([]);
  };

  function findContainer(id: string) {
    if (mainPages.find((p) => p.id === id)) return 'main';
    if (splitPages.find((p) => p.id === id)) return 'split';
    return null;
  }

  function handleDragStart(event: any) {
    setActiveId(event.active.id);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    const overId = over?.id;

    if (!overId || active.id === overId) return;

    const activeContainer = findContainer(active.id as string);
    // If over a container directly (empty state), use its id, otherwise find the item's container
    const overContainer = (overId === 'main' || overId === 'split')
      ? overId
      : findContainer(overId as string);

    if (!activeContainer || !overContainer || activeContainer === overContainer) {
      return;
    }

    // Move item to the new container's state
    const activeItem = (activeContainer === 'main' ? mainPages : splitPages).find(p => p.id === active.id);
    if (!activeItem) return;

    if (activeContainer === 'main') {
      setMainPages((items) => items.filter((item) => item.id !== active.id));
      setSplitPages((items) => {
        const newIndex = (overId === 'split') ? items.length : items.findIndex(p => p.id === overId);
        const newItems = [...items];
        newItems.splice(newIndex >= 0 ? newIndex : items.length, 0, activeItem);
        return newItems;
      });
    } else {
      setSplitPages((items) => items.filter((item) => item.id !== active.id));
      setMainPages((items) => {
        const newIndex = (overId === 'main') ? items.length : items.findIndex(p => p.id === overId);
        const newItems = [...items];
        newItems.splice(newIndex >= 0 ? newIndex : items.length, 0, activeItem);
        return newItems;
      });
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const activeContainer = findContainer(active.id as string);
    const overContainer = over ? ((over.id === 'main' || over.id === 'split') ? over.id : findContainer(over.id as string)) : null;

    if (activeContainer && overContainer && activeContainer === overContainer) {
      const activeIndex = (activeContainer === 'main' ? mainPages : splitPages).findIndex((p) => p.id === active.id);
      const overIndex = (activeContainer === 'main' ? mainPages : splitPages).findIndex((p) => p.id === over.id);

      if (activeIndex !== overIndex) {
        if (activeContainer === 'main') {
          setMainPages((items) => arrayMove(items, activeIndex, overIndex));
        } else {
          setSplitPages((items) => arrayMove(items, activeIndex, overIndex));
        }
      }
    }

    setActiveId(null);
  }

  const activePage = activeId ? (mainPages.find(p => p.id === activeId) || splitPages.find(p => p.id === activeId)) : null;

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">PDF Rearranger</h1>
          </div>

          {(mainPages.length > 0 || splitPages.length > 0) && (
            <div className="flex items-center space-x-3">
              <button
                onClick={handleReset}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={isSaving}
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Start Over
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {(mainPages.length === 0 && splitPages.length === 0) ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl mb-4">
                Rearrange, Merge, & Split PDFs
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Drag and drop your PDF files below. You can upload multiple files,
                rotate pages, and drag pages between sections to split documents.
              </p>
            </div>
            <PdfUploader onFileSelect={handleFileSelect} isProcessing={isProcessing} />
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="space-y-8">
              {/* Main Document Section */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Main Document</h2>
                    <p className="text-sm text-gray-500">{mainPages.length} pages</p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <label className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 cursor-pointer transition-colors">
                      <Plus className="w-4 h-4 mr-1.5" />
                      Add PDF
                      <input
                        type="file"
                        className="hidden"
                        accept="application/pdf"
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleFileSelect(e.target.files[0]);
                        }}
                        disabled={isProcessing}
                      />
                    </label>
                    <button
                      onClick={() => handleDownload(mainPages, 'main-document')}
                      className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                      disabled={isSaving || mainPages.length === 0}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Main
                    </button>
                  </div>
                </div>
                <PageGrid
                  id="main"
                  pages={mainPages}
                  onRotate={handleRotate}
                  onDelete={handleDelete}
                  className="bg-white"
                />
              </div>

              {/* Split Section */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                      <Split className="w-5 h-5 mr-2 text-purple-600" />
                      Extracted Pages
                    </h2>
                    <p className="text-sm text-gray-500">{splitPages.length} pages • Drag pages here to extract them</p>
                  </div>
                  <button
                    onClick={() => handleDownload(splitPages, 'extracted-pages')}
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50"
                    disabled={isSaving || splitPages.length === 0}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Extracted
                  </button>
                </div>
                <PageGrid
                  id="split"
                  pages={splitPages}
                  onRotate={handleRotate}
                  onDelete={handleDelete}
                  className="bg-purple-50/30 min-h-[200px]"
                />
              </div>
            </div>

            <DragOverlay dropAnimation={dropAnimation}>
              {activePage ? (
                <SortablePage
                  page={activePage}
                  index={0}
                  onRotate={() => { }}
                  onDelete={() => { }}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>
    </main>
  );
}
