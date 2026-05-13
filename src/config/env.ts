import * as z from "zod";
import 'dotenv/config'

const schema = z.object({
    PORT: z.string().transform(Number),
    NODE_ENV: z.string(),
    DATABASE_URL: z.string(),
    REDIS_URL: z.string(),
    RATE_LIMIT_IP: z.string().transform(Number),
    RATE_LIMIT_SESSION: z.string().transform(Number),
    MAX_CONNECTIONS: z.string().transform(Number)
})

export const env = schema.parse(process.env)