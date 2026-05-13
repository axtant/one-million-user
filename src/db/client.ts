import { Pool } from "pg";
import { env } from "../config/env";

const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 30,
})

pool.on('error', (err) => {
    console.log('Postgres pool error', err)
})
 
export async function query(text: string, params?: unknown[]) {
    return pool.query(text, params)
}

export {pool}