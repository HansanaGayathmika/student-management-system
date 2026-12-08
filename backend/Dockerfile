FROM node:22-bookworm-slim

# Prisma needs OpenSSL
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
EXPOSE 5000

# Apply migrations, seed (safe to repeat), then start the API
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/server.js"]