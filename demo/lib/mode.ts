// A web host cannot run the local model, so there the page shows saved answers instead.
export const savedOnly = Boolean(process.env.VERCEL || process.env.SAVED_ONLY);
