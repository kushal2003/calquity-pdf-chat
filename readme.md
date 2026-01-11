# Calquity Chat PDF

A high-fidelity RAG (Retrieval Augmented Generation) application for chatting with PDF documents. Features coordinate-based citations, streaming responses, and an interactive PDF viewer with highlight capabilities.

## 🚀 Features

- **PDF Ingestion**: Process PDFs with hierarchical chunking and coordinate extraction
- **RAG Pipeline**: Advanced retrieval with metadata enrichment using GPT-4o
- **Streaming Chat**: Real-time streaming responses with thought process visualization
- **Coordinate Citations**: Precise word-level bounding box coordinates for PDF highlighting
- **Interactive UI**: Modern Next.js frontend with split-view PDF viewer
- **Vector Search**: ChromaDB for efficient semantic search

## 📋 Prerequisites

- **Python 3.9+**
- **Node.js 18+** and npm
- **OpenAI API Key** (for embeddings and chat)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd calquity-chat-pdf
```

### 2. Backend Setup

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

pip install -r requirements.txt
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cd ..
```

### 4. Environment Configuration

Create a `.env` file in the root directory:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

**Important**: Remove the hardcoded API key from `app/main.py` (line 71) and ensure it reads from environment variables.

## 🏃 Running the Application

### Start the Backend Server

```bash
# From the root directory
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Or:

```bash
python app/main.py
```

The backend will be available at `http://localhost:8000`

### Start the Frontend Development Server

```bash
# From the root directory
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:3000`

## 📖 Usage

### 1. Ingest a PDF

1. Place your PDF file in the root directory (or update the path in the frontend)
2. Click "Process test.pdf" button in the UI, or
3. Use the API directly:

```bash
curl -X POST "http://localhost:8000/ingest?path=test.pdf"
```

### 2. Chat with the Document

1. Once the PDF is ingested, ask questions in the chat interface
2. The system will:
   - Search for relevant sections
   - Show reasoning steps
   - Stream the response
   - Display citations with page numbers and coordinates
3. Click on citations to highlight the relevant sections in the PDF viewer

### 3. API Endpoints

- `POST /ingest?path=<pdf_path>` - Ingest a PDF file
- `GET /chat?message=<your_question>` - Chat with the document (returns SSE stream)

