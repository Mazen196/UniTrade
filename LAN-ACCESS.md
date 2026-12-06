# UniTrade on another device (same Wi-Fi)

UniTrade now detects the computer hosting the frontend automatically. You do not
need to put your private IP address in source code or commit it to GitHub.

## 1) Start the backend on the host computer

In a terminal: `cd server`, make sure your private `server/.env` exists, then run:

```bash
npm install
npm run dev
```

The backend listens on all network interfaces on port `5000`. The existing
`server/.gitignore` excludes `.env`; do not commit database credentials or JWT secrets.

## 2) Start the frontend on the host computer

In a second terminal:

```bash
cd client
npm install
npm start
```

Create React App will normally be available on port `3000`.

## 3) Open it from the other device

Connect both devices to the same trusted Wi-Fi network. On the host computer run
`ipconfig` (Windows) and find the IPv4 address of the active Wi-Fi adapter. On the
other device open `http://HOST-LAN-IP:3000`, replacing `HOST-LAN-IP` with that address.

The frontend automatically sends API requests and loads uploaded images from
`http://HOST-LAN-IP:5000`; no IP needs to be added to the source code.

## 4) Windows Firewall

If another device cannot connect, allow Node.js or inbound TCP ports `3000` and
`5000` on a **Private** network in Windows Defender Firewall. Do not expose these
ports to Public networks or configure router port forwarding. Also ensure the Wi-Fi
router does not have AP/client isolation enabled.

## GitHub and environment files

- `client/.env` and `server/.env` are ignored by Git.
- `client/.env.example` and `server/.env.example` contain placeholders only.
- The private LAN IP is entered in the browser address bar on the second device,
  not stored in the repository.
- `REACT_APP_API_URL` can optionally override auto-detection, but leave it empty
  for normal localhost/LAN development.

This setup is for devices on the same local network only; it is not public hosting.
