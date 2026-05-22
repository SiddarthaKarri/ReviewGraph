FROM node:18-alpine

WORKDIR /app

# Copy package descriptors and install packages
COPY package*.json ./
RUN npm install

# Copy application files
COPY . .

# Expose Next.js dev server port
EXPOSE 3000

# Start Next.js in development mode for easy testing and debugging
CMD ["npm", "run", "dev"]
