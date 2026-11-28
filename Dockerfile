FROM node:24-bookworm-slim
RUN mkdir -p /usr/src/lobby
WORKDIR /usr/src/lobby
COPY package.json /usr/src/lobby/
COPY package-lock.json /usr/src/lobby/
RUN npm install --global npm@11.6.4 && npm ci
COPY . /usr/src/lobby
RUN npm run build
EXPOSE 4000

CMD [ "npm", "start" ]
