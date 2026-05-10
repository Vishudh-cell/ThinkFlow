/**
 * ThinkFlow Vector Service
 * Manages semantic embeddings and vector database operations with Qdrant
 */

import { HuggingFaceInferenceEmbeddings } from "@langchain/community/embeddings/hf";
import { QdrantVectorStore } from "@langchain/qdrant";

const QDRANT_ENDPOINT = process.env.QDRANT_URL || "http://localhost:6333";
const QDRANT_API_KEY = process.env.QDRANT_API_KEY || "";
const VECTOR_COLLECTION = process.env.QDRANT_COLLECTION_NAME || "thinkflow-knowledge";
const EMBEDDING_MODEL = "BAAI/bge-large-en-v1.5"; // High-quality open-source embeddings

/**
 * Initialize semantic embedding engine
 * Uses BAAI/bge-large-en-v1.5: state-of-the-art open source embedding model
 * @returns {HuggingFaceInferenceEmbeddings} Configured embeddings instance
 */
function initializeEmbeddings() {
  return new HuggingFaceInferenceEmbeddings({
    apiKey: process.env.HF_TOKEN,
    model: EMBEDDING_MODEL,
  });
}

/**
 * Store document chunks as vectors in Qdrant
 * @param {Array} chunks - Array of document chunks with metadata
 * @returns {Object} Vector store instance
 */
export async function storeKnowledgeVectors(chunks) {
  const embeddings = initializeEmbeddings();

  console.log(`🔄 Processing ${chunks.length} chunks into semantic vectors...`);

  const vectorStore = await QdrantVectorStore.fromDocuments(chunks, embeddings, {
    url: QDRANT_ENDPOINT,
    apiKey: QDRANT_API_KEY,
    collectionName: VECTOR_COLLECTION,
  });

  console.log(`✅ Indexed ${chunks.length} knowledge vectors in ThinkFlow`);

  return vectorStore;
}

/**
 * Retrieve semantically relevant knowledge for a query
 * @param {string} query - User's semantic query
 * @param {number} limit - Max results to retrieve (default: 4)
 * @param {string} documentId - Optional document scope filter
 * @returns {Array} Retrieved knowledge chunks
 */
export async function retrieveKnowledge(query, limit = 4, documentId = null) {
  const embeddings = initializeEmbeddings();

  const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
    url: QDRANT_ENDPOINT,
    apiKey: QDRANT_API_KEY,
    collectionName: VECTOR_COLLECTION,
  });

  let filter = undefined;
  if (documentId) {
    filter = {
      must: [
        {
          key: "metadata.docId",
          match: { value: documentId },
        },
      ],
    };
  }

  const retriever = vectorStore.asRetriever({
    k: limit,
    filter,
  });

  const results = await retriever.invoke(query);

  console.log(`🔍 Retrieved ${results.length} relevant knowledge segments`);

  return results;
}

/**
 * Remove all vectors associated with a document
 * @param {string} documentId - Document to purge
 */
export async function purgeDocumentVectors(documentId) {
  try {
    const response = await fetch(
      `${QDRANT_ENDPOINT}/collections/${VECTOR_COLLECTION}/points/delete`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(QDRANT_API_KEY && { "api-key": QDRANT_API_KEY }),
        },
        body: JSON.stringify({
          filter: {
            must: [
              {
                key: "metadata.docId",
                match: { value: documentId },
              },
            ],
          },
        }),
      }
    );

    if (!response.ok) {
      console.warn("Vector purge incomplete:", await response.text());
    } else {
      console.log(`🗑️ Purged vectors for document: ${documentId}`);
    }
  } catch (err) {
    console.warn("Error purging vectors:", err.message);
  }
}
