import { readFileSync } from 'fs'
import { join } from 'path'
import { pool } from './client'

const sql = readFileSync(join(__dirname, 'migrations/001_initial.sql'), 'utf8')

pool.query(sql)
    .then(() => {
      console.log('Migration successful')
      process.exit(0)
    })
    .catch(err => {
      console.error('Migration failed:', err)
      process.exit(1)
    })