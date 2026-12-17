"use client";
import { useEffect } from "react";
export function RegisterSw() { useEffect(() => { if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => {}); }, []); return null; }
