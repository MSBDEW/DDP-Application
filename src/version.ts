/** Build number of the data protocol. Every client writes it into snap/head as `minBuild` when it compacts;
 *  a client with a lower BUILD than head.minBuild stops writing and asks the player to refresh (v0.26, Dew 2026-12-15:
 *  a tab left open on an old version wrote old data over the city twice). Raise it whenever sync/data rules change. */
export const BUILD = 28; // v0.29.0 combined patch: team Lv80 / character Lv30 / paid pets, RPS duel, resignation — older tabs must refresh
