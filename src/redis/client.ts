import Redis from "ioredis";
import { env } from "../config/env";

const redis = new Redis(env.REDIS_URL)

redis.on('connect', () => console.log('Reddis Connected'))
redis.on('error', (err) => console.log(err, 'Redis connection failed'))

export { redis }