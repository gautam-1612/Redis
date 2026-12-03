import dotenv from "dotenv";
import { createClient } from "redis";

dotenv.config();

const redis_url = process.env.REDIS_URL;

export const redisClient = createClient({url : redis_url});

// redisClient.on("connect", () => {
//     console.log("Redis client connected")
// })
redisClient.on("ready", () => {
    console.log("Redis client ready")
})
redisClient.on("error", (error) => {
    console.log("Redis client error", error)
})
redisClient.on("end", () => {
    console.log("Redis client connection closed.")
})

export const connectRedis = async function(){
    if(!redisClient.isOpen){
        await redisClient.connect()
    }

    console.log("Redis ping : ", await redisClient.ping());
}

export const disconnectRedis = async function(){
    if(redisClient.isOpen){
        await redisClient.quit()
    }
}