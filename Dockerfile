# syntax=docker/dockerfile:1

# 1) Interface : compilée sur la plateforme de build (rapide, même en croisé),
#    le résultat (fichiers statiques) ne dépend pas de l'architecture.
FROM --platform=$BUILDPLATFORM node:22-alpine AS front
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) PocketBase : on télécharge le binaire de l'architecture cible (arm64 sur le Pi).
FROM --platform=$BUILDPLATFORM alpine:3 AS pb
ARG PB_VERSION=0.40.6
ARG TARGETARCH
RUN test -n "$PB_VERSION" \
 && apk add --no-cache unzip wget ca-certificates \
 && wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" -O /tmp/pb.zip \
 && unzip /tmp/pb.zip -d /pb \
 && chmod +x /pb/pocketbase

# 3) Image finale
FROM alpine:3
RUN apk add --no-cache ca-certificates tzdata
COPY --from=pb /pb/pocketbase /pb/pocketbase
COPY --from=front /app/dist /pb/pb_public
COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks
EXPOSE 8090
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8090", "--dir=/pb/pb_data", "--migrationsDir=/pb/pb_migrations", "--hooksDir=/pb/pb_hooks"]
