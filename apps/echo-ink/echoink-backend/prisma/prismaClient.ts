import { Pool } from '@neondatabase/serverless'
import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaClient } from '@prisma/client'
import { Context } from 'hono'

/**
 * getPrismaClient utility.
 */
export const getPrismaClient = async(c:Context)=>{
    // Workers can't reuse a socket across requests, so nothing is kept at module
    // scope and maxUses closes each connection as soon as it is released.
    const pool = new Pool({ connectionString: c.env.DATABASE_URL, maxUses: 1 })
    const prisma = new PrismaClient({
      adapter: new PrismaNeon(pool)
    })
    return prisma
}
