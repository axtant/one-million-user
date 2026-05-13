import {FastifyInstance} from "fastify";
import { pool } from "../db/client";
import { redis } from "../redis/client";

export default async function healthRoute(app: FastifyInstance) {
    app.get('/api/health', async (req, reply) => {
        try{
            await pool.query('SELECT 1')
            await redis.ping()
            reply.send({status:'ok', db:'ok', redis:'ok', uptime:process.uptime})
        }catch (err){ reply.code(500).send({status:'error', error: err})}
    })
    
}