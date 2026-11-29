"""Servidor local de la web de grabación de voz del tráiler de Quilla.

Sirve esta carpeta en http://localhost:8765 y guarda las tomas en tomas/.
  POST /api/toma?linea=02&offset=12.34   cuerpo: el audio (webm)  -> tomas/02-3.webm y 02-3.json
  POST /api/elegir?linea=02&toma=3                                 -> tomas/elegidas.json
  GET  /api/estado                                                 -> tomas y elegidas
"""
import json
import os
import re
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs

HERE = Path(__file__).resolve().parent
TOMAS = HERE / "tomas"
TOMAS.mkdir(exist_ok=True)
ELEGIDAS = TOMAS / "elegidas.json"
SAFE = re.compile(r"^[0-9]{2}[a-z]?$")


def estado():
    out = {}
    for f in sorted(TOMAS.glob("*.json")):
        if f.name == "elegidas.json":
            continue
        meta = json.loads(f.read_text())
        out.setdefault(meta["linea"], []).append(meta)
    elegidas = json.loads(ELEGIDAS.read_text()) if ELEGIDAS.exists() else {}
    return {"tomas": out, "elegidas": elegidas}


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(HERE), **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def _json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/estado":
            return self._json(estado())
        rng = self.headers.get("Range")
        path = Path(self.translate_path(u.path))
        if rng and path.is_file():
            size = path.stat().st_size
            m = re.match(r"bytes=(\d*)-(\d*)", rng)
            start = int(m.group(1)) if m and m.group(1) else 0
            end = int(m.group(2)) if m and m.group(2) else size - 1
            end = min(end, size - 1)
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(str(path)))
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(end - start + 1))
            self.end_headers()
            with open(path, "rb") as fh:
                fh.seek(start)
                self.wfile.write(fh.read(end - start + 1))
            return
        return super().do_GET()

    def do_POST(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        linea = q.get("linea", "")
        if not SAFE.match(linea):
            return self._json({"error": "linea"}, 400)
        if u.path == "/api/toma":
            data = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            n = 1 + len(list(TOMAS.glob(f"{linea}-*.webm")))
            (TOMAS / f"{linea}-{n}.webm").write_bytes(data)
            meta = {"linea": linea, "toma": n, "archivo": f"tomas/{linea}-{n}.webm", "offset": float(q.get("offset", 0))}
            (TOMAS / f"{linea}-{n}.json").write_text(json.dumps(meta))
            return self._json(meta)
        if u.path == "/api/elegir":
            e = json.loads(ELEGIDAS.read_text()) if ELEGIDAS.exists() else {}
            e[linea] = int(q.get("toma", 0))
            ELEGIDAS.write_text(json.dumps(e, indent=1))
            return self._json(e)
        return self._json({"error": "ruta"}, 404)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8765))
    print(f"Grabación de voz: http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
