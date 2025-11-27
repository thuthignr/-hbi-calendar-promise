FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy built application
COPY dist ./dist
COPY server.js ./

EXPOSE 3000

ENV NODE_ENV=production

CMD ["node", "server.js"]
