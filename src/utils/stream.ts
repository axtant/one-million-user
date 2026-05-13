import { FastifyReply } from "fastify";


export function sendEvent(reply: FastifyReply, event: string, data: string): void {
reply.raw.write(`event: ${event}\ndata: ${data}\n\n`);
}

// Send a simple message event (most common)
export function sendMessage(reply: FastifyReply, data: string): void {
sendEvent(reply, 'message', data);
}

// Ensure the data is sent immediately (no buffering)
export function flush(reply: FastifyReply): void {
reply.raw.flushHeaders();
}