import { startScheduler } from "./scheduler";
import { startTelegram } from "./telegram";
export function startBackground() { startScheduler(); void startTelegram(); }
