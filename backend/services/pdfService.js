/**
 * ThinkFlow Document Service
 * Handles parsing and extraction from various document formats
 * Supports: PDF, TXT, CSV, JSON
 */

import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { extname } from "path";

/**
 * Parse document buffer and extract content into pages
 * Intelligently handles multiple formats: PDF, TXT, JSON, CSV
 * @param {Buffer} fileBuffer - Document file contents
 * @param {string} originalName - Original filename
 * @param {string} mimeType - MIME type from upload
 * @returns {Array} Array of parsed pages with metadata
 */
export async function parseDocument(fileBuffer, originalName, mimeType) {
  const lowerName = originalName.toLowerCase();
  const isJson = mimeType === "application/json" || mimeType === "text/json" || lowerName.endsWith(".json");
  const isCsv =
    mimeType === "text/csv" ||
    mimeType === "application/csv" ||
    mimeType === "application/vnd.ms-excel" ||
    lowerName.endsWith(".csv");
  const isText = mimeType === "text/plain" || lowerName.endsWith(".txt") || isJson || isCsv;

  if (isText) {
    const rawText = fileBuffer.toString("utf8");
    let text = rawText;
    let documentFormat = "text";

    if (isJson) {
      documentFormat = "json";
      try {
        const parsed = JSON.parse(rawText);
        text = JSON.stringify(parsed, null, 2);
      } catch {
        text = rawText;
      }
    } else if (isCsv) {
      documentFormat = "csv";
      const rows = rawText
        .replace(/\r\n/g, "\n")
        .split("\n")
        .filter((line) => line.trim().length > 0)
        .map((line) => line.split(",").map((cell) => cell.trim()));
      text = rows.map((cells) => cells.join(" | ")).join("\n");
    }

    console.log(`📄 Parsed ${documentFormat}: 1 page extracted`);

    return [
      {
        pageContent: text,
        metadata: {
          loc: { pageNumber: 0 },
          page: 0,
          documentFormat,
        },
      },
    ];
  }

  // Handle PDF parsing
  const pages = [];

  await pdfParse(fileBuffer, {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(" ");
      pages.push(pageText);
      return pageText;
    },
  });

  if (pages.length === 0) {
    const fallback = await pdfParse(fileBuffer);
    if (fallback.text?.trim()) {
      pages.push(fallback.text);
    }
  }

  const documents = pages.map((pageContent, index) => ({
    pageContent,
    metadata: {
      loc: { pageNumber: index },
      page: index,
      documentFormat: "pdf",
    },
  }));

  console.log(`📄 Parsed PDF: ${documents.length} pages extracted`);

  return documents;
}
