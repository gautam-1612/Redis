// PUB = Publisher, sends a message to a channel, and all subscribers to that channel will receive the message.
// SUB = Subscriber, subscribes to a channel, and receives messages sent to that channel.

// A channel in Pub/Sub is a named place where publishers send messages and subscribers listen to receive them.

import dotenv from "dotenv";
import { createClient } from "redis";

dotenv.config()

const redisUrl = process.env.REDIS_URL

// const redis = createClient({url : redisUrl})    // normal client, can be used for both publishing and subscribing, but it cannot do both at the same time.

const channel = "demo:notifications"

async function run(){

    // We need to build 2 clients
    // 1. Publisher client - sends messages to a channel
    // 2. Subscriber client - listens to messages sent to a channel

    const publisher = createClient({url : redisUrl})
    const subscriber = createClient({url : redisUrl})

    await publisher.connect();
    await subscriber.connect();

    console.log("publisher & subscriber connected")
    console.log("publisher ping -> ", await publisher.ping())
    
    console.log("subscriber listens")

    // IMPORTANT : subscriber must be active before publisher sends messages, otherwise the messages will be lost.
    
    // Subscribing to the channel, when a message is received, the callback function will be called with the message as an argument.
    await subscriber.subscribe(channel, (message) => {
        const data = JSON.parse(message)
        console.log("Received message: ", data);
    })

    // publisher sending messages to the channel
    const event = {
        title: "redis pub/sub demo",
        message: "this is a message from publisher to subscriber",
    }

    // publishes a message to the channel, and returns the number of subscribers that received the message.
    const availableSubs = await publisher.publish(channel, JSON.stringify(event))

    console.log("Subs Count :" ,availableSubs)

    await new Promise((resolve) => {
        setTimeout(resolve, 1000)
    }); // wait for 1 second to ensure the subscriber receives the message before exiting.


    // unsubscribing and quitting the subscriber
    await subscriber.unsubscribe(channel)
    await subscriber.quit()
    console.log("subscriber quit")

    // quitting the publisher
    await publisher.quit()
    console.log("publisher quit")

    console.log("demo of pub/sub done")
    
}


run();