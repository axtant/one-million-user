import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { v4 as uuidv4 } from "uuid";
import checkRateLimit from "../services/rateLimited";
import { increment } from "../services/metrics";
import { query } from "../db/client";
import { flush, sendMessage } from "../utils/stream";
import { redis } from "../redis/client";
import { generateRes } from "../services/response";

interface ChatBody {
  session_id: string;
  message: string;
}

// Generate a valid UUID if not provided or invalid
function ensureValidUUID(id: string): string {
  // UUID regex pattern
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!id || !uuidRegex.test(id)) {
    return uuidv4();
  }
  return id;
}

async function getOrCreateSession(sessionId: string, ip: string) {
  // Try to find existing session
  const exists = await query(
    'SELECT id FROM sessions WHERE id = $1',
    [sessionId]
  );

  if (exists.rows.length > 0) {
    // Update existing session
    await query(
      'UPDATE sessions SET last_seen_at = NOW(), message_count = message_count + 1 WHERE id = $1',
      [sessionId]
    );
    return exists.rows[0].id;
  }

  // Create new session if not exists
  const result = await query(
    'INSERT INTO sessions (id, ip_address, message_count) VALUES ($1, $2, 1) RETURNING id',
    [sessionId, ip]
  );
  return result.rows[0].id;
}

async function getOrCreateConversation(sessionId: string) {
  // Try to find existing conversation
  const exists = await query(
    'SELECT id FROM conversations WHERE session_id = $1 ORDER BY updated_at DESC LIMIT 1',
    [sessionId]
  );

  if (exists.rows.length > 0) {
    // Update existing conversation
    await query(
      'UPDATE conversations SET updated_at = NOW(), message_count = message_count + 1 WHERE id = $1',
      [exists.rows[0].id]
    );
    return exists.rows[0].id;
  }

  // Create new conversation if not exists
  const result = await query(
    'INSERT INTO conversations (session_id, title, message_count) VALUES ($1, $2, 1) RETURNING id',
    [sessionId, 'New Conversation']
  );
  return result.rows[0].id;
}

export default async function chatRoute(app: FastifyInstance) {
  app.post<{ Body: ChatBody }>(
    '/api/chat',
    async (req: FastifyRequest<{ Body: ChatBody }>, reply: FastifyReply) => {
      const { session_id, message } = req.body;
      const ip = req.ip;

      // Ensure we have a valid UUID for session_id
      const validSessionId = ensureValidUUID(session_id);

      // 1. Check rate limits
      const rateCheck = await checkRateLimit(ip, validSessionId);
      if (!rateCheck.allowed) {
        await increment('metrics:blocked');
        return reply.code(429).send({
          error: 'Rate Limit Reached'
        });
      }

      // 2. Get or create session
      const sessionId = await getOrCreateSession(validSessionId, ip);

      // 3. Get or create conversation
      const conversationId = await getOrCreateConversation(sessionId);

      // 4. Save user message
      await query(
        'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
        [conversationId, 'user', message]
      );

      // 5. Set up SSE headers
      reply.raw.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        'connection': 'keep-alive',
      });
      flush(reply);

      // 6. Track active SSE
      await redis.incr('metrics:active_sse');

      // 7. Generate and stream response
      let fullResponse = '';
      try {
        for await (const word of generateRes(message, [])) {
          sendMessage(reply, word);
          flush(reply);
          fullResponse += word;
        }
      } catch (err) {
        console.error('Response generation error:', err);
      }

      // 8. Save assistant response
      await query(
        'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
        [conversationId, 'assistant', fullResponse]
      );

      // 9. Update metrics
      await redis.decr('metrics:active_sse');
      await increment('metrics:total_request');

      // 10. End stream
      reply.raw.end();
    }
  );
}