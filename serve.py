"""Serve the local game, keeping edited modules fresh across reloads."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys


class GardenHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).parent / "web"), **kwargs)

    def send_head(self):
        self.source = Path(self.translate_path(self.path)).suffix in ("", ".html", ".js", ".mjs", ".css")
        if self.source:
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def end_headers(self):
        if getattr(self, "source", False):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()


class GardenServer(ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    with GardenServer(("127.0.0.1", port), GardenHandler) as server:
        print(f"Three Notes Home at http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()
