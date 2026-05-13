import {FastifyInstance} from "fastify";
import { query } from "../db/client";
import { v4 as uuidv4 } from "uuid";

const q:string = 'SELECT m.* FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.session_id = $1 ORDER BY m.created_at ASC'

function ensureValidUUID(id: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!id || !uuidRegex.test(id)) {
    return uuidv4();
  }
  return id;
}

export default async function conversationRoute(app: FastifyInstance) {
    app.get('/api/conversations/:session_id', async(req, reply) =>{
        try{
            const {session_id} = req.params as { session_id: string}
            const validSessionId = ensureValidUUID(session_id);
            const result = await query(q, [validSessionId])
            reply.send(result.rows)

        }catch (err) {reply.code(400).send({error : "Invalid session_id format"}) }
    })
}