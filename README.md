# ThinkFlow

ThinkFlow is an intelligent document analysis platform that transforms how you interact with your documents. Upload PDFs or text files and engage in natural conversations to extract insights, with every answer grounded in your document content and backed by precise citations.

![ThinkFlow](https://img.shields.io/badge/Status-Active-success)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

- **Grounded Insights with Citations**: Get precise answers directly from your documents with page-level source references and direct quotes.
- **Streaming Responses**: Experience real-time insight generation via Server-Sent Events (SSE) for instant feedback.
- **Dual-Panel Workspace**: Professional layout combining document analysis on the left with integrated document viewer on the right.
- **Interactive Citations**: Click citations to jump directly to referenced pages in the document viewer.
- **Multi-Document Management**: Organize and analyze multiple documents simultaneously via intuitive sidebar navigation.
- **Format Support**: Process PDFs, TXT, CSV, and JSON files seamlessly.

## 🏗️ Architecture & Tech Stack

ThinkFlow features a modern, scalable architecture designed for intelligent document analysis:

### Frontend
- **Framework**: Next.js 16 with React 19 + TypeScript
- **Styling**: Tailwind CSS with custom design tokens
- **Features**: Real-time streaming, markdown rendering, embedded document viewer

### Backend
- **Framework**: Express.js with async/await patterns
- **Capabilities**: Multi-format document parsing, semantic chunking, vector indexing, RAG pipeline
- **Vector Database**: Qdrant (high-performance vector search)

### AI Models (via Hugging Face Inference API)
- **Embeddings**: `BAAI/bge-large-en-v1.5` - State-of-the-art open-source embeddings
- **Language Model**: `Qwen/Qwen2.5-7B-Instruct` - Fast, accurate instruction-following

## 📂 Project Structure

```
backend/
├── index.js                    # Server entry point
├── routes/                     # API endpoints
│   ├── chat.js                # Intelligence queries (grounded analysis)
│   ├── documents.js           # Knowledge base management
│   └── upload.js              # Document ingestion
├── services/                   # Core intelligence logic
│   ├── ragService.js          # Retrieval-augmented generation pipeline
│   ├── vectorService.js       # Semantic embeddings & vector operations
│   └── documentService.js     # Document format parsing
└── utils/                      # Utilities
    ├── chunking.js            # Intelligent text segmentation
    └── promptTemplates.js     # Prompt engineering for grounding

client/
├── app/                        # Next.js app router
│   ├── page.tsx               # Main application interface
│   └── globals.css            # Design tokens & theme
├── components/                 # React components
│   ├── ChatInterface.tsx       # Analysis interaction panel
│   ├── DocumentViewer.tsx      # Document preview & navigation
│   ├── FileUpload.tsx          # Upload handler
│   ├── Sidebar.tsx            # Knowledge base navigator
│   └── SourceCitation.tsx     # Citation reference component
└── lib/
    └── api.ts                 # Client-side API typings & utilities
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Hugging Face API token (free tier available)
- Qdrant instance (self-hosted or cloud)

### Local Development

1. **Clone and install dependencies**
   ```bash
   cd backend && npm install
   cd ../client && npm install
   ```

2. **Set up environment variables**

   Create `.env.local` in `backend/`:
   ```env
   HF_TOKEN=your_hugging_face_api_key
   QDRANT_URL=http://localhost:6333
   QDRANT_COLLECTION_NAME=thinkflow-knowledge
   PORT=8000
   FRONTEND_URL=http://localhost:3000
   ```

   Create `.env.local` in `client/`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api
   ```

3. **Start Qdrant** (if using locally):
   ```bash
   docker run -p 6333:6333 qdrant/qdrant
   ```

4. **Start the backend**:
   ```bash
   cd backend
   npm run dev  # or 'npm start' for production
   ```

5. **Start the frontend**:
   ```bash
   cd client
   npm run dev  # http://localhost:3000
   ```

## 📖 How It Works

### The RAG Pipeline

1. **Ingestion**: Upload a document → automatically parsed into format-specific text
2. **Chunking**: Text split into semantic segments (800 chars, 150 char overlap)
3. **Embedding**: Each chunk converted to high-dimensional vector representation
4. **Storage**: Vectors indexed in Qdrant for fast retrieval
5. **Retrieval**: User query converted to embedding, top-K similar chunks retrieved
6. **Generation**: Retrieved context fed to LLM with grounding constraints
7. **Citation**: Sources automatically extracted and presented

### Example Flow
```
User: "What are the main findings?"
  ↓
Embed query → Search vectors → Retrieve 8 top chunks
  ↓
Build system prompt with retrieved knowledge
  ↓
Qwen model generates answer constrained to context
  ↓
Response: "According to the document (Page 3), the main findings were..."
  ↓
User clicks citation → Document viewer jumps to Page 3
```

## 🔧 Configuration

### Chunking Strategy
- **Chunk Size**: 800 characters (150-200 tokens)
- **Overlap**: 150 characters (prevents boundary information loss)
- **Separators**: Prefers paragraph → sentence → word boundaries

### Retrieval
- **Top-K**: 8 chunks by default (configurable via `RAG_TOP_K`)
- **De-duplication**: Filters duplicate page+filename citations

### Generation
- **Temperature**: 0.3 (for deterministic, consistent responses)
- **Max Tokens**: 1500 per response

## 📦 API Reference

### POST `/api/upload`
Upload and index a document.
```json
{
  "file": <multipart file>,
  "response": {
    "document": {
      "id": "uuid",
      "filename": "document.pdf",
      "totalPages": 10,
      "totalChunks": 45,
      "fileUrl": "/api/documents/{id}/file",
      "mimeType": "application/pdf"
    }
  }
}
```

### POST `/api/chat`
Query the knowledge base with optional streaming.
```json
{
  "query": "What are the key insights?",
  "documentId": "uuid (optional)",
  "conversationHistory": [...],
  "stream": false,
  "response": {
    "insight": "The document discusses...",
    "citations": [
      { "pageNumber": 3, "filename": "doc.pdf", "preview": "..." }
    ]
  }
}
```

### GET `/api/documents`
Fetch all uploaded documents in knowledge base.

### DELETE `/api/documents/{id}`
Remove document and purge vectors from Qdrant.

### GET `/api/health`
Health check endpoint.

## 🎨 Design System

- **Primary Color**: Cyan (#0ea5e9) with teal accent (#06b6d4)
- **Typography**: Space Grotesk (headings), Inter (body)
- **Dark Theme**: Premium dark surfaces with subtle gradients
- **Radius**: 8px-24px for modern, polished UI

## 🔒 Security Considerations

- ✅ CORS configured for specific origins
- ✅ File upload validation (20MB limit, whitelisted formats)
- ✅ Grounded prompts prevent out-of-document hallucination
- ⚠️ Vectors stored in memory (use persistent backend for production)

## 📝 License

MIT License - Feel free to use ThinkFlow for personal and commercial projects.

## 🤝 Contributing

Contributions welcome! Areas for enhancement:
- [ ] User authentication & multi-user support
- [ ] Persistent database (MongoDB/PostgreSQL)
- [ ] Additional document formats (DOCX, PPT)
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Export/sharing capabilities

## 💬 Support

For issues, questions, or feature requests, open an issue or reach out to the community.

---

**Built with intelligence. Powered by knowledge.**

### Prerequisites

- Node.js 18+
- Docker (for running Qdrant locally)
- A Hugging Face token with Inference API access

### 1) Start Qdrant Vector DB

Run Qdrant using Docker:

```bash
docker run -p 6333:6333 qdrant/qdrant
```

### 2) Setup & Run Backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:

```env
HF_TOKEN=your_hugging_face_token_here
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION_NAME=insightlm-docs
FRONTEND_URL=http://localhost:3000
PORT=8000
```

Start the backend development server:

```bash
npm run dev
```
The backend will be running at `http://localhost:8000`.

### 3) Setup & Run Client

```bash
cd client
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

## ⚙️ Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|:---:|---|
| `HF_TOKEN` | ✅ | Hugging Face token for embeddings and chat inference |
| `QDRANT_URL` | ✅ | Qdrant URL (local default `http://localhost:6333`) |
| `QDRANT_API_KEY` | ❌ | Set if using a protected Qdrant instance |
| `QDRANT_COLLECTION_NAME`| ❌ | Collection name (default `notebooklm-docs`) |
| `PORT` | ❌ | Express port (default `8000`) |
| `FRONTEND_URL` | ❌ | CORS allowed origin (default `http://localhost:3000`) |

### Client

| Variable | Required | Description |
|---|:---:|---|
| `NEXT_PUBLIC_API_URL` | ❌ | Backend API base URL (default `http://localhost:8000/api`) |

## 📡 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/upload` | Upload and index a PDF/TXT document |
| `POST` | `/api/chat` | Ask a question (supports SSE streaming) |
| `GET` | `/api/documents` | List all uploaded documents |
| `GET` | `/api/documents/:id/file` | Stream an uploaded document's raw file |
| `DELETE` | `/api/documents/:id` | Delete a document and its vectors |
| `GET` | `/api/health` | Backend health check |

## ⚠️ Notes & Limitations

- **In-Memory Document Store**: The backend currently uses an in-memory map for the document list (`documentStore`) and file buffers. If the server restarts, the document list in the UI will reset, although vectors in Qdrant will persist.
- **File Serving**: Uploaded source files are served directly from memory via `GET /api/documents/:id/file` for rendering in the client-side document viewer.
