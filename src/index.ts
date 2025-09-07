import app from "./app";
import { env } from "./utils/env";
import { checkConnection } from "./database";
// import { insertDataFromSheet } from "./cron/cronJobs";
import { fetchAndInsertData } from "./handlers/sheets.handler";

const PORT = env.PORT;
async function startServer() {

    const isDatabaseConnected = await checkConnection();
    if (!isDatabaseConnected) {
        console.error("Database connection failed. Exiting...");
        process.exit(1);
    }

    const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        // insertDataFromSheet();
        fetchAndInsertData();
    });
    process.on("SIGINT", () => {
        server.close(() => {
            console.log("Server is shutting down");
            process.exit(0);
        })
    })
    process.on("SIGTERM", () => {
        server.close(() => {
            console.log("Server is shutting down");
            process.exit(0);
        })
    })
    process.on("uncaughtException", (error) => {
        console.error("Uncaught Exception:", error);
        process.exit(1);
    })
    return server;
}

startServer();