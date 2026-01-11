import { create } from 'zustand';

export interface Citation {
  page: number;
  bboxes: number[][]; 
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  steps: string[];
  citations?: Citation[];
}

interface ChatState {
  messages: Message[];
  isSplitView: boolean;
  activeCitation: Citation | null;
  transientSearch: string[]; 
  addMessage: (msg: Message) => void;
  updateAssistantMessage: (content: string, step?: string) => void;
  setSplitView: (val: boolean) => void;
  setActiveCitation: (citation: Citation | null) => void;
  setTransientSearch: (chunks: string[]) => void; 
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  isSplitView: false,
  activeCitation: null,
  transientSearch: [], 

  addMessage: (msg) => set((state) => ({ 
    messages: [...state.messages, msg] 
  })),

  setSplitView: (val) => set({ isSplitView: val }),
  
  setActiveCitation: (citation) => set({ activeCitation: citation }),

  setTransientSearch: (chunks) => set({ transientSearch: chunks }),

  updateAssistantMessage: (content, step) => set((state) => {
    const newMessages = [...state.messages];
    const lastMsg = newMessages[newMessages.length - 1];
    if (lastMsg && lastMsg.role === 'assistant') {
      if (content) lastMsg.content += content;
      if (step && !lastMsg.steps.includes(step)) lastMsg.steps.push(step);
    }
    return { messages: newMessages };
  }),
}));