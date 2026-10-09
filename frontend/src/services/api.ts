// Compatibility wrapper. Keep one Axios client so auth, refresh cookies,
// base URL, and error handling remain consistent across the application.
export { default, default as api } from "../api";
export { uploadImage, getAiDailyFeed, sendAiInteraction } from "../api";
