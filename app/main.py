
import os
import json
import asyncio
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from app.rag.graph import PDFGraph
from app.rag.service import IngestionService
os.environ["OPENAI_API_KEY"] = "sk-..." # removing it rn , because of github violation

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_headers=["*"],
    allow_methods=["*"],
)

@app.post("/ingest")
async def ingest_file(path: str = "test.pdf"):
    service = IngestionService()
    count = await service.ingest_pdf(path)
    return {"status": "success", "chunks": count}

@app.get("/chat")
async def chat(message: str):
    graph = PDFGraph()

    async def event_generator():
        inputs = {
            "query": message, 
            "steps": [], 
            "documents": [], 
            "citations": [],
            "search_previews": [] 
        }
        
        try:
            async for event in graph.app.astream(inputs, stream_mode="updates"):
                for node_name, data in event.items():
                    if "steps" in data:
                        yield f"data: {json.dumps({'type': 'step', 'content': data['steps'][-1]})}\n\n"

                    if "search_previews" in data:
                        yield f"data: {json.dumps({'type': 'search_update', 'content': data['search_previews']})}\n\n"
                    
                    if "generation" in data:
                        yield f"data: {json.dumps({'type': 'clear_search'})}\n\n"
                        yield f"data: {json.dumps({'type': 'text', 'content': data['generation']})}\n\n"

                    if "citations" in data and data["citations"]:
                        yield f"data: {json.dumps({'type': 'metadata', 'citations': data['citations']})}\n\n"
        
        except Exception as e:
            print(f"Error in graph execution: {e}")
            yield f"data: {json.dumps({'type': 'text', 'content': ' An error occurred during processing.'})}\n\n"
        
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)