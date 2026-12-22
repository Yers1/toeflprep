# Local copy of the site: like "python -m http.server", plus the /v/<hash>/ addresses from vercel.json.
import http.server, re, sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(re.sub(r'^/v/\w+/', '/', path))


http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8000), Handler).serve_forever()
