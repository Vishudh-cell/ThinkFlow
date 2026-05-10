/**
 * ThinkFlow Intelligence Service
 * Core RAG (Retrieval-Augmented Generation) pipeline for document analysis
 */

import { HfInference } from "@huggingface/inference";
import { retrieveKnowledge } from "./vectorService.js";
import { buildContextualPrompt } from "../utils/promptTemplates.js";

const hf = new HfInference(process.env.HF_TOKEN);
const INTELLIGENCE_MODEL = "Qwen/Qwen2.5-7B-Instruct";
const KNOWLEDGE_RETRIEVAL_COUNT = Number(process.env.RAG_TOP_K || 8);

/**
 * Generate intelligent response using grounded knowledge retrieval
 * @param {string} userQuery - User's question
 * @param {string} documentId - Optional document scope filter
 * @param {Array} conversationHistory - Previous messages for context
 * @returns {Object} { insight, citations }
 */
export async function generateInsight(userQuery, documentId = null, conversationHistory = []) {
  // Retrieve relevant knowledge chunks
  const knowledgeChunks = await retrieveKnowledge(userQuery, KNOWLEDGE_RETRIEVAL_COUNT, documentId);

  if (knowledgeChunks.length === 0) {
    return {
      insight: "I couldn't find relevant information in your documents. Please try rephrasing your question or ensure documents are uploaded.",
      citations: [],
    };
  }

  // Build contextualized prompt system message
  const systemPrompt = buildContextualPrompt(knowledgeChunks);

  // Construct conversation
  const messages = [{ role: "system", content: systemPrompt }];

  // Add recent conversation context (last 6 messages)
  const recentConversation = conversationHistory.slice(-6);
  for (const msg of recentConversation) {
    messages.push({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    });
  }

  // Add current query
  messages.push({ role: "user", content: userQuery });

  // Generate response
  const response = await hf.chatCompletion({
    model: INTELLIGENCE_MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 1500,
  });

  const insight = response.choices[0].message.content;

  // Extract citations from knowledge chunks
  const citations = knowledgeChunks.map((chunk) => ({
    pageNumber: chunk.metadata?.pageNumber || "Unknown",
    filename: chunk.metadata?.filename || "Unknown",
    preview: chunk.pageContent.substring(0, 150) + "...",
  }));

  // Deduplicate citations
  const uniqueCitations = citations.filter(
    (citation, index, self) =>
      index === self.findIndex(
        (c) => c.pageNumber === citation.pageNumber && c.filename === citation.filename
      )
  );

  return { insight, citations: uniqueCitations };
}

/**
 * Generate streaming insight response using Server-Sent Events
 * @param {string} userQuery - User's question
 * @param {string} documentId - Optional document scope
 * @param {Array} conversationHistory - Previous messages
 * @param {Object} res - Express response object
 */
export async function generateInsightStream(userQuery, documentId = null, conversationHistory = [], res) {
  // Retrieve relevant knowledge
  const knowledgeChunks = await retrieveKnowledge(userQuery, KNOWLEDGE_RETRIEVAL_COUNT, documentId);

  if (knowledgeChunks.length === 0) {
    res.write(`data: ${JSON.stringify({ type: "citations", citations: [] })}\n\n`);
    res.write(`data: ${JSON.stringify({
      type: "insight",
      insight: "I couldn't find relevant information in your documents. Please try rephrasing your question or ensure documents are uploaded.",
    })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: "complete" })}\n\n`);
    res.end();
    return;
  }

  // Send citations first
  const citations = knowledgeChunks.map((chunk) => ({
    pageNumber: chunk.metadata?.pageNumber || "Unknown",
    filename: chunk.metadata?.filename || "Unknown",
    preview: chunk.pageContent.substring(0, 150) + "...",
  }));

  const uniqueCitations = citations.filter(
    (citation, index, self) =>
      index === self.findIndex(
        (c) => c.pageNumber === citation.pageNumber && c.filename === citation.filename
      )
  );

  res.write(`data: ${JSON.stringify({ type: "citations", citations: uniqueCitations })}\n\n`);

  // Build contextualized prompt
  const systemPrompt = buildContextualPrompt(knowledgeChunks);
  const messages = [{ role: "system", content: systemPrompt }];

  const recentConversation = conversationHistory.slice(-6);
  for (const msg of recentConversation) {
    messages.push({ role: msg.role === "assistant" ? "assistant" : "user", content: msg.content });
  }
  messages.push({ role: "user", content: userQuery });

  // Stream response
  const stream = hf.chatCompletionStream({
    model: INTELLIGENCE_MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 1500,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      res.write(`data: ${JSON.stringify({ type: "insight", insight: content })}\n\n`);
    }
  }

  res.write(`data: ${JSON.stringify({ type: "complete" })}\n\n`);
  res.end();
}
