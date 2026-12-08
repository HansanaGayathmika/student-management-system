FROM node:22-bookworm-slim

# Prisma needs OpenSSL
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Placeholder only so the Prisma config can load while building.
# The real DATABASE_URL is provided by docker-compose at runtime.
ARG DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
RUN DATABASE_URL="$DATABASE_URL" npx prisma generate && npm run build

ENV NODE_ENV=production
EXPOSE 5000

# Apply migrations, seed (safe to repeat), then start the API
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/server.js"]