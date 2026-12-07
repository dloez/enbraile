import { client } from "../api/_lib/db.js";
import { sweepFiles } from "../api/_lib/sweep.js";

try {
  console.log(JSON.stringify(await sweepFiles()));
} finally {
  client.close();
}
