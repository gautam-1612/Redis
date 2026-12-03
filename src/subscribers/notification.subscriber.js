import dotenv from "dotenv";
import { redisClient } from "../redis/client.js";
import { createClient } from "redis";

dotenv.config()
const redisUrl = process.env.REDIS_URL

const notification_channel = "notifications" 

// Notification setup
// {
//     id,
//     title,
//     message,
//     createdAt
// }


export const publishNotification = async function(notification){
    await redisClient.publish(notification_channel, JSON.stringify(notification))
}

const subscriberClient = createClient({
    url: redisUrl
})

subscriberClient.on("error", (err) => console.log("Redis Subscriber Client Error", err));

const subscribeToNotification = async function(){
    await subscriberClient.connect()

    await subscriberClient.subscribe(notification_channel, (message) => {

        try{
            const data = JSON.parse(message);
            
            console.log("title : ", data?.title);
            console.log("message : ", data?.message);
            console.log("createdAt : ", data?.createdAt);

        }catch(error){
            console.error("Error parsing message: ", error);
        }

    })
}

// async function always return a promise.

subscribeToNotification().catch(error => {
    console.error("Error in subscribing to notifications: ", error);
    process.exit(1); // Exit the process with an error code
})
