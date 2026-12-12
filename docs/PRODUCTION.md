# Production deployment notes

## Runtime requirements

- Node.js 20 or later and MongoDB.
- The server uses Socket.IO's built-in in-memory adapter, so no Redis service is needed. This supports a single server instance; horizontal scaling requires a shared Socket.IO adapter.
- A public HTTPS origin for the web app. Terminate TLS at the hosting provider/load balancer; the web container proxies `/api/` and `/socket.io/` to the server.
- Production environment variables from `.env.example`. In production the server rejects development JWT secrets, localhost database URLs, insecure cookies, mock AI/email/transcription, and incomplete provider credentials.
- Configure either Cloudinary or S3 credentials. Uploaded files currently return direct provider URLs; do not put confidential files in these buckets until access-controlled downloads or signed URL handling is added.
- SMTP credentials are required for account verification, password resets, and invitations.
- OpenAI credentials enable summaries and uploaded-audio transcription. Upload a supported audio recording from the meeting's Transcript tab; recordings are not captured automatically by the meeting room.
- For TURN, configure `TURN_SERVER` and the coturn REST `static-auth-secret` as `TURN_SHARED_SECRET`. The API issues one-hour, user-scoped ICE credentials to authenticated users.

## Local container run

Create `.env` from `.env.example`, then run `docker compose up --build`. Nginx serves the web app and reverse-proxies API and Socket.IO requests to the server. The server readiness check requires MongoDB.

## Known production scaling limitation

The meeting room currently uses peer-to-peer WebRTC mesh. It is suitable only for small rooms; larger production meetings need an SFU media service (for example, LiveKit or mediasoup) and a corresponding client/server integration. TURN improves NAT traversal but does not make mesh suitable for large groups.
