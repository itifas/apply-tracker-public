FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

# Dev dependencies stay in the image: the build, the migrations and the seed need them.
COPY frontend/package.json frontend/package-lock.json ./
COPY frontend/prisma/schema.prisma ./prisma/
RUN npm ci

COPY backend/docker/container-start.sh /usr/local/bin/container-start.sh
RUN sed -i 's/\r$//' /usr/local/bin/container-start.sh \
	&& chmod +x /usr/local/bin/container-start.sh

# The build needs no secrets and no database; both are only read at start.
COPY frontend/ ./
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["/usr/local/bin/container-start.sh"]
