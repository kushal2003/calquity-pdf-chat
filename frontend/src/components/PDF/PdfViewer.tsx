'use client';
import { useState, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { motion } from 'framer-motion';
import { useChatStore } from '@/store/useChatStore';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

export default function PdfViewer() {
  const { activeCitation } = useChatStore();
  const [numPages, setNumPages] = useState<number>();
  
  const [manualPageNumber, setManualPageNumber] = useState<number | null>(null);
  const SCALE = 1.2;

  const pageNumber = activeCitation?.page || manualPageNumber || 1;

  const goToPage = (offset: number) => {
    setManualPageNumber(pageNumber + offset);
  };

  return (
    <div className="relative h-full w-full overflow-auto bg-slate-100 flex flex-col items-center p-8">
      <div className="relative shadow-2xl bg-white border border-slate-300">
        <Document 
          file="/test.pdf" 
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
          loading={<div className="p-10 text-slate-500 font-medium">Loading Document...</div>}
        >
          <Page pageNumber={pageNumber} scale={SCALE} />
          
          {activeCitation && activeCitation.page === pageNumber && activeCitation.bboxes && (
            activeCitation.bboxes.map((box: number[], idx: number) => (
              <motion.div 
                key={`${idx}-${box.join(',')}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute bg-yellow-400/40 border border-yellow-600 mix-blend-multiply pointer-events-none z-50 shadow-sm"
                style={{
                  left: `${box[0] * SCALE}px`,
                  top: `${box[1] * SCALE}px`,
                  width: `${(box[2] - box[0]) * SCALE}px`,
                  height: `${(box[3] - box[1]) * SCALE}px`,
                }}
              />
            ))
          )}
        </Document>
      </div>

      <div className="mt-6 flex items-center gap-4 bg-white px-4 py-2 rounded-full shadow-md border border-slate-200 z-[100]">
        <button 
          disabled={pageNumber <= 1} 
          onClick={() => goToPage(-1)}
          className="text-xs font-bold hover:text-blue-600 disabled:text-slate-300"
        >
          Prev
        </button>
        <span className="text-xs font-mono">Page {pageNumber} of {numPages || '--'}</span>
        <button 
          disabled={pageNumber >= (numPages || 0)} 
          onClick={() => goToPage(1)}
          className="text-xs font-bold hover:text-blue-600 disabled:text-slate-300"
        >
          Next
        </button>
      </div>
    </div>
  );
}