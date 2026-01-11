import asyncio
from langchain_core.documents import Document
from langchain_community.vectorstores.utils import filter_complex_metadata
from app.rag.loaders import HierarchicalLoader
from app.rag.enricher import MetadataEnricher
from app.rag.retriever import VectorManager

class IngestionService:
    def __init__(self):
        self.loader = HierarchicalLoader()
        self.enricher = MetadataEnricher()
        self.vm = VectorManager()

    async def ingest_pdf(self, path: str):
        chunks = self.loader.process_pdf(path)
        final_docs = []
        
        for c in chunks: 
            meta = await self.enricher.enrich(c['text'])
            
            if "questions" in meta and isinstance(meta["questions"], list):
                meta["questions"] = " | ".join(meta["questions"])
            
            doc_metadata = {
                **c['metadata'], 
                **meta          
            }

            if "bbox" in doc_metadata and isinstance(doc_metadata["bbox"], list):
                import json
                doc_metadata["bbox"] = json.dumps(doc_metadata["bbox"])
            
            doc = Document(
                page_content=c['text'], 
                metadata=doc_metadata
            )
            final_docs.append(doc)
            
        cleaned_docs = filter_complex_metadata(final_docs)
        self.vm.add_documents(cleaned_docs)
        return len(cleaned_docs)