# Air-Gapped / ITAR-Safe Local Deployment Image for SpecPass
# Zero external runtime dependencies — runs completely offline inside a shop firewall.
FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public

ENV PORT=3000
ENV SPECPASS_AIR_GAPPED=true

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
