import os
import json 
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from app.config import settings

class VectorManager:
    def __init__(self):
        self.embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
        
        db_path = os.path.abspath(settings.CHROMA_PATH)
        if not os.path.exists(db_path):
            os.makedirs(db_path, exist_ok=True)
            
        self.db = Chroma(
            persist_directory=db_path,
            embedding_function=self.embeddings,
            collection_name="pdf_rag"
        )

    def add_documents(self, docs):
        """Adds documents and ensures persistence."""
        if not docs:
            return
        self.db.add_documents(docs)
        print(f" Successfully saved {len(docs)} docs to {settings.CHROMA_PATH}")

    def get_context(self, query: str, k: int = 4):
        """Retrieves documents and parses coordinate metadata."""
        docs = self.db.similarity_search(query, k=k)
        
        for doc in docs:
            if "bbox" in doc.metadata and isinstance(doc.metadata["bbox"], str):
                try:
                    doc.metadata["bbox"] = json.loads(doc.metadata["bbox"])
                except Exception as e:
                    print(f" Error parsing bbox for doc: {e}")
        
        return docs