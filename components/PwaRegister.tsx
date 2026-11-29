"use client";
import { useEffect } from "react";
export default function PwaRegister() { useEffect(() => { navigator.serviceWorker?.register("/sw.js").catch(() => {}); }, []); return null; }
