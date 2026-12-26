#!/usr/bin/env python3
"""Collecte les copies locales des épreuves PAESE-UAC dans Campusly.

L'archive officielle de la Bibliothèque de l'UAC (bu-uac.org/epreuves)
publie ses fichiers en accès libre via /epreuves/{id}/link. Ce script
télécharge ces PDF dans `public/documents/paese/{id}.pdf` afin que
Campusly serve ses propres copies, puis — uniquement si toutes les
copies sont présentes — bascule l'URL des épreuves publiées vers les
fichiers locaux (helper `pub` de services/mocks/fixtures/exams.ts).

Modes :
  --check-size   mesure le poids total sans rien écrire (CI)
  --collect      télécharge les copies et bascule les liens (CI/local)

Usage local :  python3 scripts/collect-paese.py --collect
Prérequis    : accès réseau à bu-uac.org (bibliothèque stdlib seule).
Les identifiants PAESE sont lus depuis les appels pub(<id>, ...) des
fixtures. Reprise sur échec possible : les fichiers présents sont sautés.
"""

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURES = ROOT / "services/mocks/fixtures/exams.ts"
OUTDIR = ROOT / "public/documents/paese"
LINK = "https://bu-uac.org/epreuves/{pid}/link"
HEADERS = {"User-Agent": "CampuslyCollector/1.0 (+archive-publique-PAESE)"}
WORKERS = 4


def write_summary(lines):
    """Affiche le résumé et l'écrit dans le job summary GitHub (si présent).

    Les logs complets ne sont pas lisibles depuis tous les environnements ;
    le résumé transite donc par le job summary (visible via l'API check-runs).
    """
    text = "\n".join(lines)
    print(text)
    target = os.environ.get("GITHUB_STEP_SUMMARY")
    if target:
        with open(target, "a", encoding="utf-8") as fh:
            fh.write(text + "\n")


def load_ids():
    text = FIXTURES.read_text(encoding="utf-8")
    ids = [int(x) for x in re.findall(r"^\s*pub\((\d+),", text, re.M)]
    if not ids:
        raise SystemExit("Aucun identifiant PAESE trouvé dans les fixtures.")
    return ids, text


def fetch_bytes(pid):
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(LINK.format(pid=pid), headers=HEADERS)
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.read(), resp.headers.get("Content-Length")
        except Exception as exc:  # réseau, HTTP, timeout...
            last = exc
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"échec après 3 tentatives: {last}")


def measure_one(pid):
    """Poids du fichier distant (Content-Length si dispo, sinon corps lu)."""
    try:
        req = urllib.request.Request(LINK.format(pid=pid), headers=HEADERS)
        with urllib.request.urlopen(req, timeout=60) as resp:
            length = resp.headers.get("Content-Length")
            if length:
                return pid, int(length), None
            return pid, len(resp.read()), None
    except Exception as exc:
        return pid, 0, str(exc)


def download_one(pid):
    dest = OUTDIR / f"{pid}.pdf"
    if dest.exists() and dest.stat().st_size > 0:
        return pid, dest.stat().st_size, "existant"
    data, _ = fetch_bytes(pid)
    if not data.startswith(b"%PDF-"):
        raise RuntimeError(f"contenu inattendu ({data[:8]!r}), pas un PDF")
    dest.write_bytes(data)
    return pid, len(data), "téléchargé"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--check-size", action="store_true", help="mesurer sans écrire")
    group.add_argument("--collect", action="store_true", help="télécharger les copies locales")
    args = parser.parse_args()

    ids, fixtures_text = load_ids()
    print(f"{len(ids)} épreuves PAESE à traiter")

    if args.check_size:
        total, unknown, failures = 0, 0, []
        with ThreadPoolExecutor(max_workers=WORKERS) as pool:
            for pid, size, err in pool.map(measure_one, ids):
                if err:
                    failures.append(pid)
                elif size:
                    total += size
                else:
                    unknown += 1
        print(f"TOTAL_BYTES={total} ({total / 1_000_000:.1f} Mo) inconnues={unknown} échecs={len(failures)}")
        if failures:
            print("échecs:", failures[:20])
        print(json.dumps({"total_bytes": total, "unknown": unknown, "failures": len(failures)}))
        write_summary([
            "## Collecte PAESE — mesure",
            f"- Fichiers mesurés : {len(ids)}",
            f"- Poids total : {total} octets ({total / 1_000_000:.1f} Mo)",
            f"- Tailles inconnues : {unknown}",
            f"- Échecs : {len(failures)}",
        ])
        return 0

    OUTDIR.mkdir(parents=True, exist_ok=True)
    done, failures, total = 0, [], 0
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = {pool.submit(download_one, pid): pid for pid in ids}
        for fut in as_completed(futures):
            pid = futures[fut]
            try:
                _, size, _ = fut.result()
                done += 1
                total += size
                if done % 50 == 0:
                    print(f"  {done}/{len(ids)} copies…")
            except Exception as exc:
                failures.append((pid, str(exc)))
                print(f"  ÉCHEC {pid}: {exc}")

    print(f"Copies locales: {done}/{len(ids)} ({total / 1_000_000:.1f} Mo)")
    if failures:
        print("Liens NON basculés (copies incomplètes). Relancer pour reprendre.")
        write_summary([
            "## Collecte PAESE — collecte",
            f"- Copies : {done}/{len(ids)} ({total / 1_000_000:.1f} Mo)",
            f"- Échecs : {len(failures)} — liens non basculés",
        ])
        return 1

    remote = "`https://bu-uac.org/epreuves/${paeseId}/link`"
    local = "`/documents/paese/${paeseId}.pdf`"
    if remote not in fixtures_text:
        print("Helper déjà local ou motif introuvable : fixtures inchangées.")
        write_summary([
            "## Collecte PAESE — collecte",
            f"- Copies : {done}/{len(ids)} ({total / 1_000_000:.1f} Mo)",
            "- Fixtures déjà en copies locales (ou motif introuvable)",
        ])
        return 0
    FIXTURES.write_text(fixtures_text.replace(remote, local), encoding="utf-8")
    print("Fixtures basculées vers les copies locales (/documents/paese/<id>.pdf).")
    write_summary([
        "## Collecte PAESE — collecte",
        f"- Copies : {done}/{len(ids)} ({total / 1_000_000:.1f} Mo)",
        "- Fixtures basculées vers les copies locales (/documents/paese/<id>.pdf)",
    ])
    return 0


if __name__ == "__main__":
    sys.exit(main())
