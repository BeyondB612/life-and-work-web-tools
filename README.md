# File Transfer — End-to-End Encrypted Transfer PWA

A self-hostable Next.js PWA for transferring **end-to-end encrypted** text and large files (500MB+) between mobile and desktop devices.

## Features

- **PWA Installable** on iOS, Android, Windows, macOS, and Linux (tool-specific manifest and Service Worker).
- **6-Character Space Codes (`0-9A-Za-z`)**: Cryptographically random, case-sensitive codes with copyable invite links (`/temp-file-transfer/?join=CODE`) and locally generated QR codes (zero external API calls). Older `/?join=CODE` links continue to work.
- **Host Allow / Deny Gate**: Every joining device waits for explicit host approval (`Allow` / `Deny`) with a matching `XX-XX-XX` Safety Code to verify key exchange.
- **Multi-Device Ephemeral Spaces**: Approve multiple devices, remove/kick devices (automatically rotates the AES-256-GCM room key), and close the space immediately when the host leaves.
- **True End-to-End Encryption (Web Crypto API)**:
  - Ephemeral **ECDH P-256** + **HKDF-SHA256** key exchange on approval.
  - **AES-256-GCM** room key encrypts all text messages, file metadata (including filenames), and every 256 KiB binary file chunk with unique 96-bit IVs and AAD binding.
  - The Node.js relay server never sees plaintext messages, filenames, file contents, or the room key, and stores nothing on disk.
- **Large File Streaming (500MB+)**: On-demand chunked binary WebSocket streaming with windowed ACK backpressure. Uses the **File System Access API** (`showSaveFilePicker`) on supported desktop browsers to write decrypted chunks directly to disk with minimal RAM usage, falling back cleanly to Blob downloads on mobile/Safari/Firefox.

## Quick Start (Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the tool directory, or `http://localhost:3000/temp-file-transfer/` for File Transfer.

## Adding a tool

Give each tool its own route under `src/app/<tool-slug>/` and add it to `src/lib/tools.ts` to list it at the bottom of the directory and tool landing pages. Keep tool UI and metadata in its own route layout rather than a shared header. For an installable tool, provide a distinct manifest with its own `id`, `start_url`, and `scope`, plus a service worker scoped to that route. Use tool-specific cache names and only remove that tool's old caches.

File Transfer's WebSocket relay remains at `/api/ws`; route-specific app paths do not change the reverse proxy configuration.

## Production Build & Self-Hosting (Plain Node.js)

```bash
npm install
npm run build
SITE_URL=https://tools.example.com PORT=3000 HOSTNAME=0.0.0.0 npm start
```

Health check endpoint: `GET /api/health`

### SEO & Canonical Origin

Set `SITE_URL` (or `NEXT_PUBLIC_SITE_URL`) at runtime to pin the canonical origin used in `<link rel="canonical">`, Open Graph/Twitter metadata, JSON-LD, `robots.txt`, and `sitemap.xml`. When unset, the server automatically resolves the origin from reverse-proxy headers (`X-Forwarded-Proto`, `X-Forwarded-Host`, and `Host`).

### Reverse Proxy & HTTPS Note

> **Important:** Modern browsers restrict the **Web Crypto API** (`crypto.subtle`) and **PWA installation** to Secure Contexts (`https://` or `http://localhost`). When self-hosting for mobile/LAN/internet access, put File Transfer behind your reverse proxy with TLS enabled and WebSocket forwarding on `/api/ws`.

#### Example: Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name drop.example.com;

    # ssl_certificate ...
    # ssl_certificate_key ...

    location /api/ws {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### Example: Caddy

```caddyfile
drop.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

## Testing

```bash
npm test
npm run lint
npm run build
```
