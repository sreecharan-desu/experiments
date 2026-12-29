/* Debug wrapper for Stockfish */
postMessage("sf-debug:worker started");

try {
  importScripts(new URL("sf-engine.js", self.location.href).href);
  postMessage("sf-debug:importScripts done");
} catch (e) {
  postMessage("sf-error:importScripts failed: " + (e.message || e));
}
