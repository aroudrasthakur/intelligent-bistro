import dotenv from "dotenv";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4000);
const listenHost = process.env.LISTEN_HOST ?? "0.0.0.0";

const app = createApp();

app.listen(port, listenHost, () => {
  console.log(`API listening on http://${listenHost === "0.0.0.0" ? "localhost" : listenHost}:${port} (bind ${listenHost})`);
});