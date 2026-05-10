import { Router } from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { parseDocument } from "../services/pdfService.js";
import { chunkDocuments } from "../utils/chunking.js";
import { storeKnowledgeVectors } from "../services/embeddingService.js";
const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "text/plain",
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel",
      "application/json",
      "text/json",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, TXT, CSV, and JSON files are allowed"), false);
    }
  },
});

// In-memory document store (for development)
// In production, use a proper database like MongoDB or PostgreSQL
export const documentStore = new Map();
export const documentFileStore = new Map();

/**
 * POST /api/upload
 * Upload and process a document through the ThinkFlow pipeline:
 * Parse Document → Chunk → Generate Vectors → Store in Qdrant
 */
router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const documentId = uuidv4();
    const filename = req.file.originalname;
    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;
    const fileUrl = `/api/documents/${documentId}/file`;

    console.log(`\n📤 Processing document: ${filename}`);
    console.log(`   Document ID: ${documentId}`);

    // Step 1: Parse document
    console.log("   [1/3] Parsing document...");
    const documentPages = await parseDocument(fileBuffer, filename, mimeType);

    // Step 2: Chunk into semantic segments
    console.log("   [2/3] Creating semantic chunks...");
    const chunks = await chunkDocuments(documentPages, documentId, filename);
    console.log(`   Created ${chunks.length} knowledge chunks`);

    // Step 3: Generate embeddings & store vectors
    console.log("   [3/3] Indexing vectors in ThinkFlow...");
    await storeKnowledgeVectors(chunks);

    // Store document metadata
    documentStore.set(documentId, {
      id: documentId,
      filename,
      uploadedAt: new Date().toISOString(),
      totalPages: documentPages.length,
      totalChunks: chunks.length,
      fileSize: req.file.size,
      fileUrl,
      mimeType,
    });

    documentFileStore.set(documentId, {
      buffer: fileBuffer,
      mimeType,
      filename,
    });

    console.log(`   ✅ Successfully indexed "${filename}"\n`);

    res.json({
      success: true,
      document: {
        id: documentId,
        filename,
        totalPages: documentPages.length,
        totalChunks: chunks.length,
        fileUrl,
        mimeType,
      },
      message: `"${filename}" indexed successfully. ${chunks.length} knowledge chunks ready for ThinkFlow analysis.`,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      error: "Failed to process document",
      message: error.message,
    });
  }
});

export default router;
