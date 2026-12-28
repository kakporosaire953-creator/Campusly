import "@testing-library/jest-dom/vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";

/**
 * Environnement de test Campusly.
 * Aucun appel réseau : les tests d'authentification branchent le client API
 * sur les fonctions serveur réelles via tests/backendMock.ts, contre une
 * base temporaire jetable par test (CAMPUSLY_DATA_DIR).
 */
const testDataDir = mkdtempSync(path.join(tmpdir(), "campusly-test-db-"));
process.env.CAMPUSLY_DATA_DIR = testDataDir;

beforeEach(() => {
  window.localStorage.clear();
  rmSync(testDataDir, { recursive: true, force: true });
});

afterEach(() => {
  cleanup();
});

// jsdom ne fournit pas matchMedia (utilisé par certains composants responsive)
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
