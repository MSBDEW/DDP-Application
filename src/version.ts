/** Build number of the data protocol. Every client writes it into snap/head as `minBuild` when it compacts;
 *  a client with a lower BUILD than head.minBuild stops writing and asks the player to refresh (v0.26, Dew 2026-12-15:
 *  a tab left open on an old version wrote old data over the city twice). Raise it whenever sync/data rules change. */
export const BUILD = 31; // v0.32.0 HQ mailboxes (sendLetter/markLetter/deleteLetter/sendReport/decideReport/fixReport) — older tabs must refresh
