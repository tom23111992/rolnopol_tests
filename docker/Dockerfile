FROM node:22-alpine AS source
RUN apk add --no-cache git
ARG ROLNOPOL_REPO=https://github.com/jaktestowac/rolnopol.git
ARG ROLNOPOL_REF
RUN test -n "$ROLNOPOL_REF" || (echo "ROLNOPOL_REF build arg is required" && exit 1)
WORKDIR /src
RUN git init -q . \
 && git remote add origin "$ROLNOPOL_REPO" \
 && git fetch -q --depth 1 origin "$ROLNOPOL_REF" \
 && git checkout -q FETCH_HEAD \
 && rm -rf .git

FROM node:22-alpine
ENV PORT=3000
WORKDIR /app
COPY --from=source /src/package.json /src/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --from=source /src ./
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=10 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/healthcheck > /dev/null || exit 1
CMD ["node", "./api/index.js"]
