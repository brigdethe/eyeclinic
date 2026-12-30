"""Optional later-only static preview. No CMS backend, submissions or proxying."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlsplit,unquote
import argparse,mimetypes
ROOT=Path(__file__).resolve().parent.parent/'site-kountry'
mimetypes.add_type('text/javascript','.mjs');mimetypes.add_type('application/octet-stream','.framercms')
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def send_head(self):
  path=unquote(urlsplit(self.path).path)
  target=(ROOT/path.lstrip('/')).resolve()
  if not target.is_relative_to(ROOT.resolve()):self.send_error(403);return
  if target.is_dir():target=target/'index.html'
  status=404 if path=='/404' or not target.is_file() else 200
  if not target.is_file():target=ROOT/'404/index.html'
  body=target.read_bytes();self.send_response(status);self.send_header('Content-Type',self.guess_type(str(target)));self.send_header('Content-Length',str(len(body)));self.end_headers()
  import io
  return io.BytesIO(body)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8000);args=p.parse_args()
 ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
