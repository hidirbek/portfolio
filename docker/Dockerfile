# Image for the upload package ("npm run pack"): the built site and the server, nothing else.
# The build context is the package itself, so nothing is compiled here.
FROM node:24-alpine
# Marks the images of this site, so an update can clear its own old ones and nobody else's.
LABEL uz.khidirbek.portfolio="site"
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY dist ./dist
# The contact form's messages are written here; on the server the folder is kept on the host.
RUN mkdir data && chown node:node data
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
