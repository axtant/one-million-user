import { FastifyInstance } from "fastify";
import { getCount } from "../services/metrics";


export default async function statsRoute(app:FastifyInstance) {
    app.get('/api/stats', async (req, reply) =>{
        reply.send({
            rps: await getCount('metrics:total_request'),
            active_sse: await getCount('metrics:active_sse'),
            total_request: await getCount('metrics:total_request'),
            blocked: await getCount('metrics:blocked')
        })
    })
}