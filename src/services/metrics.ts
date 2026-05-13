import { redis } from "../redis/client"

export async function increment(key:string):Promise<void> {
    await redis.incr(key)
}
export async function getCount(key:string):Promise<number> {
    const val = await redis.get(key)
    return val ? parseInt(val) : 0    
}

