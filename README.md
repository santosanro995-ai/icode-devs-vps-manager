# ICODEDEVS VPS MANAGEMENT V4

Termux: Node.js 18+; unzip the project and run `npm start`, then open http://127.0.0.1:8787.

The provisioning flow creates a Railway service from `lscr.io/linuxserver/openssh-server:latest`, writes its OpenSSH environment variables, requests deployment, and attempts to create a Railway TCP proxy for container port 2222. The LinuxServer image uses SSH user `icode` with sudo access, not root. Railway returns the external proxy hostname and port; the app must never fabricate these values.

Important: Railway's GraphQL schema can evolve. If `tcpProxyCreate` or a variable mutation returns a schema error, the dashboard shows the actual Railway error. Railway plan limits, service deployment readiness, and TCP proxy availability still apply. This is a containerized SSH server, not a full hardware VM. Credentials are held in the Node process memory and Railway service variables; do not expose this dashboard publicly without admin authentication and HTTPS.
