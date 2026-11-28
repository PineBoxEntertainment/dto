FROM node:24-bookworm-slim
RUN mkdir -p /usr/src/node
WORKDIR /usr/src/node
COPY package.json /usr/src/node/
COPY package-lock.json /usr/src/node/

RUN npm install --global npm@11.6.4 && npm ci
COPY . /usr/src/node
RUN npm run build
EXPOSE 9500

CMD [ "npm", "run", "game" ]
