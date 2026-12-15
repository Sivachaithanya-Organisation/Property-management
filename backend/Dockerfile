FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=5000

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY src ./src

# Run as the unprivileged "node" user (uid 1000). The app needs no writable disk:
# all data is kept in memory.
USER node

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node", "src/server.js"]
