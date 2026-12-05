import { app } from "../src/server.js";
import { databaseReady, connectDatabase } from "../src/database.js";

export default async function handler(req, res) {
  if (!databaseReady()) {
    await connectDatabase();
  }
  return app(req, res);
}
