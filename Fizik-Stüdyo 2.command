#!/usr/bin/python3
"""Launch Fizik Stüdyo from Finder or a terminal on macOS."""
import argparse
import hashlib
import ipaddress
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import subprocess
from urllib.error import URLError
from urllib.request import urlopen

HOST = '127.0.0.1'
ROOT = Path(__file__).resolve().parent
STATUS_PATH = '/__fizik_studyo_ready'
PUBLIC_FILES = {'index.html', 'manifest.webmanifest', 'sw.js'}
PUBLIC_DIRS = {'assets', 'css', 'src', 'vendor'}
IDENTITY = hashlib.sha256(str(ROOT).encode()).hexdigest().encode()


class StudioServer(ThreadingHTTPServer):
    request_queue_size = 64


class StudioHandler(SimpleHTTPRequestHandler):
    def allowed_path(self):
        path = Path(self.translate_path(self.path)).resolve()
        if path == ROOT:
            return True
        try:
            parts = path.relative_to(ROOT).parts
        except ValueError:
            return False
        if len(parts) == 1:
            return parts[0] in PUBLIC_FILES
        return parts[0] in PUBLIC_DIRS and all(not part.startswith('.') for part in parts)

    def do_HEAD(self):
        if self.allowed_path():
            super().do_HEAD()
        else:
            self.send_error(404)

    def do_GET(self):
        if self.path != STATUS_PATH:
            if self.allowed_path():
                super().do_GET()
            else:
                self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(IDENTITY)))
        self.end_headers()
        self.wfile.write(IDENTITY)

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_message(self, *_args):
        pass


def already_running(host, port):
    try:
        with urlopen(f'http://{host}:{port}{STATUS_PATH}', timeout=0.5) as response:
            return response.read(len(IDENTITY) + 1) == IDENTITY
    except (URLError, TimeoutError):
        return False


def open_studio(host, port, open_browser):
    url = f'http://{host}:{port}/'
    print(f'Fizik Stüdyo: {url}', flush=True)
    if open_browser:
        subprocess.run(['/usr/bin/open', url], check=False)


def lan_host(address):
    if address:
        candidate = ipaddress.IPv4Address(address)
    else:
        # UDP connect selects the default interface without sending a packet.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(('192.0.2.1', 9))
            candidate = ipaddress.IPv4Address(probe.getsockname()[0])
    if candidate.is_loopback or candidate.is_unspecified or candidate.is_multicast:
        raise ValueError('Yerel ağda kullanılabilecek bir IPv4 adresi gerekli.')
    return str(candidate)


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--no-open', action='store_true')
    args.add_argument('--lan', nargs='?', const='', metavar='IP',
                      help='Yerel ağdan erişimi aç. İsteğe bağlı olarak bu Mac’in IPv4 adresini belirt.')
    options = args.parse_args()
    try:
        host = HOST if options.lan is None else lan_host(options.lan)
    except (OSError, ValueError) as error:
        args.exit(1, f'Yerel ağ adresi seçilemedi: {error}\n')
    handler = partial(StudioHandler, directory=str(ROOT))
    for port in range(8080, 8091):
        try:
            server = StudioServer((host, port), handler)
        except OSError:
            if already_running(host, port):
                open_studio(host, port, not options.no_open)
                return
            continue
        with server:
            open_studio(host, server.server_port, not options.no_open)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
        return
    args.exit(1, 'Fizik Stüdyo başlatılamadı. 8080–8090 yerel bağlantı noktaları kullanımda.\n')


if __name__ == '__main__':
    main()
