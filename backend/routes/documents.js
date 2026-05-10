import { Router } from "express";
import { documentStore, documentFileStore } from "./upload.js";
import { purgeDocumentVectors } from "../services/embeddingService.js";

const router = Router();

/**
 * GET /api/documents
 * Fetch all documents in the user's knowledge base
 */
router.get("/", (req, res) => {
  const documents = Array.from(documentStore.values());
  res.json({
    success: true,
    documents,
    total: documents.length,
  });
});

/**
 * GET /api/documents/:id/file
 * Download/view document file
 */
router.get("/:id/file", (req, res) => {
  const { id } = req.params;
  const file = documentFileStore.get(id);

  if (!file) {
    return res.status(404).json({ error: "Document not found" });
  }

  // Serve text-based files inline, PDFs for download
  const mimeType = 
    file.mimeType === "application/csv" ||
    file.mimeType === "text/csv" ||
    file.mimeType === "application/vnd.ms-excel" ||
    file.mimeType === "application/json" ||
    file.mimeType === "text/json"
      ? "text/plain"
      : file.mimeType;

  res.setHeader("Content-Type", mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${file.filename}"`);
  res.send(file.buffer);
});

/**
 * DELETE /api/documents/:id
 * Remove document from knowledge base and purge vectors
 */
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!documentStore.has(id)) {
      return res.status(404).json({ error: "Document not found" });
    }

    const doc = documentStore.get(id);

    // Purge vectors from Qdrant
    await purgeDocumentVectors(id);

    // Remove from local store
    documentStore.delete(id);
    documentFileStore.delete(id);

    console.log(`🗑️ Removed from knowledge: ${doc.filename}`);

    res.json({
      success: true,
      message: `"${doc.filename}" removed from ThinkFlow knowledge base`,
    });
  } catch (error) {
    console.error("Deletion error:", error);
    res.status(500).json({
      error: "Failed to remove document",
      message: error.message,
    });
  }
});

export default router;
