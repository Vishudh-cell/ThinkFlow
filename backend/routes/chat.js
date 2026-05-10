import { Router } from "express";
import { generateInsight, generateInsightStream } from "../services/ragService.js";

const router = Router();

/**
 * POST /api/chat
 * Send a query to analyze documents and generate grounded insights
 * Body: { query, documentId?, conversationHistory?, stream? }
 */
router.post("/", async (req, res) => {
  try {
    const { query, documentId, conversationHistory = [], stream = false } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ error: "Query is required" });
    }

    console.log(`\n💭 Analyzing: "${query.substring(0, 80)}..."`);

    if (stream) {
      // Stream response via Server-Sent Events
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      await generateInsightStream(query, documentId, conversationHistory, res);
    } else {
      // Standard response
      const result = await generateInsight(query, documentId, conversationHistory);

      console.log(`   ✅ Insight generated (${result.citations.length} citations)`);

      res.json({
        success: true,
        insight: result.insight,
        citations: result.citations,
      });
    }
  } catch (error) {
    console.error("Analysis error:", error);
    res.status(500).json({
      error: "Failed to generate insight",
      message: error.message,
    });
  }
});

export default router;
