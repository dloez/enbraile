import { parentPort, workerData } from "node:worker_threads";
import { type ArtJob, drawArt } from "./map-art-job.js";

parentPort?.postMessage(await drawArt(workerData as ArtJob));
