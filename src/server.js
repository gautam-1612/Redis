import dotenv from "dotenv";
import app from "./app.js";
import { testConnection } from "./db/pool.js";
import { connectRedis, disconnectRedis } from "./redis/client.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    
    await testConnection();
    await connectRedis();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}


// SIGINT is the even Operating system triggers when the process is terminated, like while running in terminal the file we press (ctrl + c)
process.on("SIGINT", async() => {
  await disconnectRedis();
  process.exit(0);

// process.exit(0)	Successful termination
// process.exit(1)	Termination due to an error or failure
})


startServer();
