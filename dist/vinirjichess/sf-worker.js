/* Debug wrapper for Stockfish */
postMessage("sf-debug:worker started");

try {
  importScripts("/sf-engine.js");
  postMessage("sf-debug:importScripts done");
} catch (e) {
  postMessage("sf-error:importScripts failed: " + (e.message || e));
}
