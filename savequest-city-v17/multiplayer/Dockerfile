FROM node:24-alpine
WORKDIR /app
COPY . .
RUN mkdir -p /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=4100 DATA_DIR=/data NODE_ENV=production
USER node
VOLUME ["/data"]
EXPOSE 4100
CMD ["node", "multiplayer/server.cjs"]
