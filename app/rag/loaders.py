import pdfplumber
import json
from langchain_text_splitters import RecursiveCharacterTextSplitter

class HierarchicalLoader:
    def __init__(self):
        self.child_splitter = RecursiveCharacterTextSplitter(chunk_size=300, chunk_overlap=20)

    def process_pdf(self, path: str):
        docs_to_ingest = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                words = page.extract_words()
                if not words: continue
                
                full_text = " ".join([w['text'] for w in words])
                chunks = self.child_splitter.split_text(full_text)
                
                word_pointer = 0
                for chunk in chunks:
                    chunk_words_metadata = []
                    search_accum = ""
                    
                    for i in range(word_pointer, len(words)):
                        word_text = words[i]['text']
                        if word_text in chunk:
                            chunk_words_metadata.append({
                                "text": word_text,
                                "bbox": [float(words[i]['x0']), float(words[i]['top']), 
                                         float(words[i]['x1']), float(words[i]['bottom'])]
                            })
                            search_accum += word_text + " "
                        
                        if len(search_accum.strip()) >= len(chunk):
                            word_pointer = i
                            break

                    docs_to_ingest.append({
                        "text": chunk,
                        "metadata": {
                            "page": page.page_number,
                            "source": path,
                            "word_map": json.dumps(chunk_words_metadata)
                        }
                    })
        return docs_to_ingest