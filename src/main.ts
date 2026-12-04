// Vercel finds a NestJS app only by its entry file name (src/main, src/app, ...); the real entry point
// lives in the infrastructure layer, so this file only forwards to it.
import './infrastructure/main.js';
