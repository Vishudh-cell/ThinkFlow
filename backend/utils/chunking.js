/**
 * ThinkFlow Semantic Chunking Strategy
 * 
 * Strategy: Recursive Character-Based Text Splitting
 * 
 * Parameters:
 *   - Chunk Size: 800 characters (balance between specificity & context)
 *   - Overlap: 150 characters (prevents information loss at boundaries)
 *   - Separators: ["\n\n", "\n", ". ", " ", ""] (natural text boundaries first)
 * 
 * Why this approach?
 * 1. Respects natural document structure (paragraphs → sentences → words)
 * 2. 800 chars = ~150-200 tokens, ideal for RAG retrieval
 * 3. 150 char overlap ensures sentences split across chunks are preserved
 * 4. Maintains source metadata for accurate citations
 * 
 * Alternative strategies considered:
 *   - Fixed chunking: Too rigid, breaks mid-sentence
 *   - Semantic clustering: Expensive, adds latency
 *   - Heading-based: Requires structured documents
 */

import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 800,
  chunkOverlap: 150,
  separators: ["\n\n", "\n", ". ", " ", ""],
  lengthFunction: (text) => text.length,
});

/**
 * Chunk documents into semantic segments with preserved metadata
 * @param {Array} documents - Array of document pages/objects
 * @param {string} documentId - Unique document identifier
 * @param {string} filename - Original filename for citations
 * @returns {Array} Array of chunks with enhanced metadata for RAG
 */
export async function chunkDocuments(documents, documentId, filename) {
  // Normalize and clean document text
  const preparedDocs = documents.map(doc => ({
    ...doc,
    pageContent: cleanDocumentText(doc.pageContent),
  }));

  // Split into semantic chunks
  const chunks = await textSplitter.splitDocuments(preparedDocs);

  // Enhance each chunk with indexing metadata
  return chunks.map((chunk, index) => ({
    ...chunk,
    metadata: {
      ...chunk.metadata,
      docId: documentId,
      filename,
      chunkIndex: index,
      // Convert 0-indexed page numbers to 1-indexed for user display
      pageNumber: (chunk.metadata?.loc?.pageNumber || chunk.metadata?.page || 0) + 1,
    },
  }));
}

/**
 * Normalize and clean raw document text
 * Removes artifacts from PDF parsing and formatting
 * @param {string} text - Raw document text
 * @returns {string} Cleaned text ready for chunking
 */
function cleanDocumentText(text) {
  return text
    .replace(/\r\n/g, "\n")       // Normalize line endings (cross-platform)
    .replace(/\n{3,}/g, "\n\n")   // Remove excessive whitespace
    .replace(/\s{2,}/g, " ")      // Collapse multiple spaces
    .replace(/-\n/g, "")          // Fix hyphenated line breaks
    .trim();
}
