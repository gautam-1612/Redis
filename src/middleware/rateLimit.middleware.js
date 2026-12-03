

import { redisClient } from "../redis/client.js";

// Decide rate limiting rules first

// 5 requests only in 30sec , based on what kind of app it is, we can change the rate limit rules. 
// For example, if it is a banking app, we can set it to 1 request in 60sec. If it is a social media app, we can set it to 10 requests in 30sec.

// 1. Create a rate limit middleware function that will check the number of requests made by a user in a given time period.

const RATE_LIMIT_WINDOW_SECONDS = 60; // 60 seconds
const RATE_LIMIT_MAX_REQUESTS = 5; // 5 requests

export const productsRateLimiter = async function(req, res, next) {
    try{
        // We have to deal with IP address of the user, because we want to limit the number of requests made by a user in a given time period.
        // Each IP address will have its own rate limit counter. We can use Redis to store the rate limit counters for each IP address.

        // rate_limit:products:<IP_ADDRESS>      eg. 123.232.433.23
        // rate_limit:products:::1

        // lets say 1 user is crossing the rate limit, it will not block other users

        const ip = req.ip || 'unknown'
        const rateLimitKey = `rate_limit:products:${ip}`;
        
        // Since all our application servers use the same Redis database, they can access the same rate-limit counters. 
        // This means that even if a user sends requests to different servers, their request count is maintained centrally using their IP address. 
        // Unlike a simple in-memory counter, Redis keeps the count consistent across all servers.

        // using INCR, and Redis automatically creates the key if it doesn't already exist.
        const requestCount = await redisClient.incr(rateLimitKey);  // incrementing requestCount.
        if(requestCount === 1){
            await redisClient.expire(rateLimitKey, RATE_LIMIT_WINDOW_SECONDS); // set expiry time for the key
        }

        res.setHeader('X-RateLimit-Limit', RATE_LIMIT_MAX_REQUESTS);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT_MAX_REQUESTS - requestCount));
        res.setHeader('X-RateLimit-Reset', RATE_LIMIT_WINDOW_SECONDS);

        if(requestCount > RATE_LIMIT_MAX_REQUESTS){
            res.status(429).json({success: false,  message: 'Too many requests. Please try again later.' });
            return; // stop further processing of the request
        }

        next();

    }catch(error){
        console.error("rate limit redis error ", error)
        next(error);
    }
}