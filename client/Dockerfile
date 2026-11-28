FROM node:24-bookworm-slim
WORKDIR /usr/src/client
RUN npm install --global npm@11.6.4
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . ./
EXPOSE 8080
CMD ["npm", "start"]
