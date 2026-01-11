'use client';
import { useChatStore, Citation } from '@/store/useChatStore';
import { FileText, ChevronRight } from 'lucide-react';

export default function SourceCard({ index, citation }: { index: number, citation: Citation }) {
  const { setActiveCitation, activeCitation } = useChatStore();
  const isActive = activeCitation === citation;

  return (
    <button
      onClick={() => setActiveCitation(citation)}
      className={`flex items-center gap-3 p-3 rounded-xl border transition-all shrink-0 w-44 ${
        isActive 
          ? 'border-blue-600 bg-blue-50 shadow-md ring-1 ring-blue-600' 
          : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm'
      }`}
    >
      <div className={`p-2 rounded-lg ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
        <FileText size={16} />
      </div>
      <div className="flex-1 text-left overflow-hidden">
        <p className="text-[10px] font-bold text-slate-400 uppercase">Source [{index}]</p>
        <p className="text-sm font-semibold text-slate-700 truncate">Page {citation.page}</p>
      </div>
      <ChevronRight size={14} className={isActive ? 'text-blue-600' : 'text-slate-300'} />
    </button>
  );
}