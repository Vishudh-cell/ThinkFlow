const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
export const FILE_BASE = API_BASE.replace(/\/api$/, "");

export function resolveFileUrl(fileUrl: string): string {
  if (!fileUrl) return "";
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) return fileUrl;
  return `${FILE_BASE}${fileUrl.startsWith("/") ? "" : "/"}${fileUrl}`;
}

/**
 * Upload a document to ThinkFlow knowledge base
 */
export async function uploadDocument(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Upload failed");
  }

  return response.json();
}

/**
 * Send a query for document analysis (non-streaming)
 */
export async function sendMessage(
  query: string,
  documentId?: string,
  conversationHistory?: ChatMessage[]
): Promise<AnalysisResponse> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, documentId, conversationHistory, stream: false }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Analysis failed");
  }

  return response.json();
}

/**
 * Send a query with streaming insight response
 */
export async function sendMessageStream(
  query: string,
  documentId?: string,
  conversationHistory?: ChatMessage[],
  onInsight: (content: string) => void = () => {},
  onCitations: (citations: Citation[]) => void = () => {},
  onDone: () => void = () => {}
): Promise<void> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, documentId, conversationHistory, stream: true }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Analysis failed");
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === "insight") {
            onInsight(data.insight);
          } else if (data.type === "citations") {
            onCitations(data.citations);
          } else if (data.type === "complete") {
            onDone();
          }
        } catch {
          // skip invalid JSON
        }
      }
    }
  }
}

/**
 * Get all documents in knowledge base
 */
export async function getDocuments(): Promise<DocumentsResponse> {
  const response = await fetch(`${API_BASE}/documents`);
  if (!response.ok) throw new Error("Failed to fetch documents");
  return response.json();
}

/**
 * Remove document from knowledge base
 */
export async function deleteDocument(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/documents/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete document");
}

/**
 * Check ThinkFlow backend status
 */
export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

// ======= Type Definitions =======

export interface UploadResponse {
  success: boolean;
  document: {
    id: string;
    filename: string;
    totalPages: number;
    totalChunks: number;
    fileUrl: string;
    mimeType: string;
  };
  message: string;
}

export interface Citation {
  pageNumber: number | string;
  filename: string;
  preview: string;
}

// Alias for backward compatibility
export type Source = Citation;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AnalysisResponse {
  success: boolean;
  insight: string;
  citations: Citation[];
}

// Alias for backward compatibility
export type ChatResponse = AnalysisResponse;

export interface DocumentInfo {
  id: string;
  filename: string;
  uploadedAt: string;
  totalPages: number;
  totalChunks: number;
  fileSize: number;
  fileUrl: string;
  mimeType: string;
}

export interface DocumentsResponse {
  success: boolean;
  documents: DocumentInfo[];
  total: number;
}
