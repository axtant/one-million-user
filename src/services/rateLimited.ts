import { env } from "../config/env";
import { redis } from "../redis/client";

export default async function checkRateLimit(ip:string, sessionId: string) {
    const ipCount = await redis.incr(`rl:ip:${ip}`)
        if(ipCount === 1){
            await redis.expire(`rl:ip:${ip}`, 60)
        }
        if (ipCount > env.RATE_LIMIT_IP) {
            return {allowed: false}
        }
    const sessionCount = await redis.incr(`rl:sess:${sessionId}`)
    if (sessionCount === 1) {
      await redis.expire(`rl:sess:${sessionId}`, 60)
    }
    if (sessionCount > env.RATE_LIMIT_SESSION) {
      return { allowed: false }
    }
    return { allowed: true }
}


