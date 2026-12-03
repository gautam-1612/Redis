
// Redis type	    Node.js Redis commands

// String	        set(), get(), incr()
// List	            lPush(), rPush(), lRange()
// Hash	            hSet(), hGet(), hGetAll()
// Set	            sAdd(), sMembers(), sIsMember()
// Sorted Set	    zAdd(), zRange(), zRank() 
// ttl (Time To Live. In Redis, TTL determines how long a key should exist before Redis automatically expires and deletes it.)



import dotenv from "dotenv";
import { createClient } from "redis";

dotenv.config()

const redisUrl = process.env.REDIS_URL

const redis = createClient({url : redisUrl})

const run = async function(){
    try{
        // open connection to redis server
        await redis.connect()
        console.log('connected to redis.')
        console.log("ping : ", await redis.ping());

        // +++++++++++++++++++++++++++++++++++++++++++++++
        // ================ STRINGS
        // +++++++++++++++++++++++++++++++++++++++++++++++

        // STRING
        // stores 1 value under 1 key
        // plain text, numbers stored as text, counters

        // example  
        // key: page_views
        // value: "100"

        const stringKey = "demo:page_views"; // demo is just a label, not necessary to use, "This is the page_views key belonging to the demo section"
        await redis.set(stringKey, "100");

        const pageViews = await redis.get("demo:page_views");  // or await redis.get(stringKey);
        console.log(pageViews);

        // redis string can also work like counter
        const afterIncr = await redis.incr(stringKey); // returns 101? How string addition is possible ? Redis stores the value as a string, but INCR knows how to interpret a numeric string as a number.
        console.log(typeof afterIncr)    // number ? why ? wasn't that a string ? the Redis INCR command returns a number to your Node.js application, even though Redis stores the value as a string.

        // +++++++++++++++++++++++++++++++++++++++++++++++
        // ================ HASH
        // +++++++++++++++++++++++++++++++++++++++++++++++

        // hash stores many small fields under 1 key
        // small object or map 

        // example
        // key : keyame
        // fields:
        // name -> "gautam"
        // email -> "gautam@gmail.com"

        const hashKey = "demo:user:profile"
        await redis.hSet(hashKey, {
            name: "gautam",
            city: "India",
            email: "gautam@gmail.com"
        })

        console.log(await redis.hGet(hashKey, "name"))      // hGet - (key , field)
            
        console.log(await redis.hGetAll(hashKey))           // { name: 'gautam', city: 'India', email: 'gautam@gmail.com' }


        // +++++++++++++++++++++++++++++++++++++++++++++++
        // ================ LIST
        // +++++++++++++++++++++++++++++++++++++++++++++++

        // Ordered collection of values

        //lPush - pushed element from left / beginning.
        //lRange - Reads items from list.
        // const listKey = "demo:messages";
        // await redis.lPush(listKey, "hello");
        // await redis.lPush(listKey, "hi redis");

        // const list = await redis.lRange(listKey, 0, -1);        // (key, start from, end at)       examples: 0, -1 -> start from 0th index, go till last element     -2, -1 -> print second last and last element
        // console.log(list);

        //rPush - pushes element from right / end.
        // const listkey2 = "demo:messages2";
        // await redis.rPush(listkey2, "hello")
        // await redis.rPush(listkey2, "hi redis");

        // await redis.rPush("messages", ["hello", "hi", "welcome"]); // multiple pushes we can also do. same with lPush

        // const list2 = await redis.lRange(listkey2, 0, -1)
        // console.log(list2);

        //ltrim() - It removes all elements outside the specified range.   Example : ["A", "B", "C", "D", "E"]    await redis.lTrim(listKey, 0, 2);   ->    ["A", "B", "C"]


        // +++++++++++++++++++++++++++++++++++++++++++++++
        // ================ SET
        // +++++++++++++++++++++++++++++++++++++++++++++++ 
        
        // unique values only

        const setKey = "demo:tags"

        await redis.sAdd(setKey, "nodejs")
        await redis.sAdd(setKey, "nextjs")
        await redis.sAdd(setKey, "nextjs")  // ignored, only unique values
        // await redis.sAdd("users", ["Arman", "Rahul", "Amit"]);  // multiple pushes

        const tagCount = await redis.sCard(setKey);  // sCard() -> It returns the number of unique members in a Redis Set.
        const members = await redis.sMembers(setKey);  // sMemebers() -> Get all elements from inside the set
        const exists = await redis.sIsMember(setKey, "nodejs");  // sIsMembers() -> checks if element exists or not, returns true or false
        
        console.log(tagCount)
        console.log(members)
        console.log(exists)

        // zAdd() - used to add one or more unique members to a Sorted Set, with each member associated with a numerical score.
                //  Redis automatically arranges members in ascending order based on their scores.

        const rankKey = "leaderBoard:rank"
        await redis.zAdd(rankKey,{score: 100, value: "Doom"})
        await redis.zAdd(rankKey, [{score: 100, value: "Gautam"}, {score: 90, value: "eduDrop"}, {score: 0, value: "gutti"}])

        const newScore = await redis.zIncrBy(rankKey, 50, "Gautam");
        console.log(newScore)

        const result1 = await redis.zRange(rankKey, 0, -1);
        console.log(result1);

        // ZREVRANK returns the rank (position) of a member in a Sorted Set in descending order of scores (highest score gets the highest rank priority, i.e. rank 0).
        const result2 = await redis.zRevRank(rankKey, "Gautam");       // zRevRank() returns a single integer
        console.log(result2);
        

        // +++++++++++++++++++++++++++++++++++++++++++++++
        // ================ TTL - Time to Live
        // +++++++++++++++++++++++++++++++++++++++++++++++      
        
        // Expire() - How long a perticular key can exists before being deleted automatically.

        const otpKey = "demo:otp"

        await redis.set(otpKey, "123456")
        await redis.expire(otpKey, 60)      // 60 seconds

        // ttl() - Shows time, till when a key is alive
        const ttl = await redis.ttl(otpKey);
        console.log(ttl)                              // 60



        await redis.persist("demo:otp");  // Remove expiration

        console.log(await redis.ttl("demo:otp")); // -1 , means TTL is not set on that key.



        await redis.quit();   // closing connection
    }
    catch(error) {
        console.error("demo failed : ", error);
        process.exit(1);
    }
}

run();

 