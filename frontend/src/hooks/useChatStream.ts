import { useChatStore, Citation } from '@/store/useChatStore';

export const useChatStream = () => {
  const { addMessage, updateAssistantMessage, setSplitView, setActiveCitation } = useChatStore();

  const startStream = async (query: string) => {
    setSplitView(true);
    addMessage({ role: 'user', content: query, steps: [] });
    addMessage({ role: 'assistant', content: '', steps: [] });

    try {
      const response = await fetch(`http://localhost:8000/chat?message=${encodeURIComponent(query)}`);
      
      if (!response.body) throw new Error('ReadableStream not supported');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          
          const data = line.replace('data: ', '').trim();
          if (data === '[DONE]') break;
          
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'search_update') {
                useChatStore.setState({ transientSearch: parsed.content });
            } 
            else if (parsed.type === 'clear_search') {
                useChatStore.setState({ transientSearch: [] });
            }
            if (parsed.type === 'step') {
              updateAssistantMessage('', parsed.content);
            } 
            else if (parsed.type === 'text') {
              updateAssistantMessage(parsed.content);
            } 
            else if (parsed.type === 'metadata' || parsed.citations) {
              const rawCitations = parsed.citations || parsed.content;
              const citations: Citation[] = Array.isArray(rawCitations) ? rawCitations : [rawCitations];

              useChatStore.setState((state) => {
                const newMessages = [...state.messages];
                const lastMsg = newMessages[newMessages.length - 1];
                if (lastMsg && lastMsg.role === 'assistant') {
                  lastMsg.citations = citations; 
                }
                return { messages: newMessages };
              });

              if (citations.length > 0) {
                setActiveCitation(citations[0]);
              }
            }
          } catch (e) {
            console.warn("JSON Parse Error:", e);
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
      updateAssistantMessage(" Error: Backend connection failed.");
    }
  };

  return { startStream };
};