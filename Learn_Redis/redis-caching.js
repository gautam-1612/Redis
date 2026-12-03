
// Caching is the process of temporarily storing frequently accessed data in a faster storage system so that future requests can retrieve it more quickly 
// instead of repeatedly fetching it from the original data source.
// Benfits :
// 1. Reduce DB load
// 2. Improve Response time

// Cache-Aside Pattern (also called Lazy Loading) 
// The application first checks Redis. If the data is unavailable, it fetches the data from the primary database (PostgreSQL), stores it in Redis, and returns it.

// Cache-Aside flow
// 1. Client requests data
//    GET /users/1

// 2. Application checks Redis
//    Does user:1 exist in cache?

// 3. Cache HIT or MISS
//    - HIT → Return cached data.
//    - MISS → Query PostgreSQL.

// 4. Store data in Redis
//    Save the database result with a TTL.

// 5. Return response to client



import dotenv from "dotenv";
import { createClient } from "redis";

dotenv.config()

const redisUrl = process.env.REDIS_URL

const redis = createClient({url : redisUrl})

// concepts

const cacheKey = "demo:products"
const cacheTtlSeconds = 60        // cache will expire in 60 sec.

const run = async function(){

    let dbProducts = ["keyboard", "mouse", "laptop"] // main DB fetching at Line 62
    console.log(dbProducts)

    await redis.connect();
    console.log(await redis.ping());

    // first request - cache miss, as no cache available 
    // so we need to fetch from DB first.

    let cached = await redis.get(cacheKey)

    if(cached){
        console.log("Cache Hit")
        console.log("data", JSON.parse(cached))
    }
    else{
        console.log("Cache Miss")

        // read from main DB
        const products = dbProducts

        // setEx() - Set with Expiry
        // cacheKey → The name of the box where you store the data.
        // cacheTtlSeconds → How long the box should exist (in seconds).
        // JSON.stringify(products) → Converts your JavaScript products array into a string so Redis can store it.  "["keyboard", "mouse", "laptop"]"

        await redis.setEx(cacheKey, cacheTtlSeconds, JSON.stringify(products))
        cached = await redis.get(cacheKey);
        console.log("cached : ", JSON.parse(cached))
    }


    // stale cache problem
    console.log("changing prods .........")
    dbProducts = ["keyboard", "mouse", "laptop", "desktop"] 
    console.log(dbProducts);

    console.log("stale cached : ", JSON.parse(cached));

    // cache invalidation
    // When DB changes, delete old cache

    await redis.del(cacheKey); //deleting key
    
    if(cached){
        let updatedData = dbProducts;
        await redis.setEx(cacheKey, cacheTtlSeconds, JSON.stringify(updatedData));
        cached = await redis.get(cacheKey);
        console.log("fresh cache : ", JSON.parse(cached))
    }

    
    await redis.del(cacheKey); //deleting key

    await redis.quit();
}


run();