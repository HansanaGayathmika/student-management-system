import rateLimit from "express-rate-limit";


const FIFTEEN_MINUTES = 15 * 60 * 1000;

const message = (text: string) => ({ status: "error", message: text });

// General limit for every API route
export const apiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests, please try again later"),
});

// Strict limit for login: only failed attempts count
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many failed login attempts, please try again in 15 minutes"),
});