# Build Stage 1
# This build created a staging docker image
#

FROM node:26.14.0-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS appbuild
WORKDIR /usr/src/csaf-validator-service
COPY . .
RUN npm ci && \
    npm run dist

# Build Stage 2
# This build takes the production build from staging build
#

FROM node:26.14.0-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f
WORKDIR /usr/src/app
RUN apk add hunspell hunspell-en hunspell-de-de && \
	ln -s /usr/share/hunspell/en_US.aff /usr/share/hunspell/en.aff && \
	ln -s /usr/share/hunspell/en_US.dic /usr/share/hunspell/en.dic && \
	ln -s /usr/share/hunspell/de_DE.aff /usr/share/hunspell/de.aff && \
	ln -s /usr/share/hunspell/de_DE.dic /usr/share/hunspell/de.dic 
ENV NODE_ENV=production
COPY --from=appbuild /usr/src/csaf-validator-service/dist /usr/src/app
COPY ./backend/config/development.json /usr/src/app/config/production.json

# Check version and available dictionaries
ENV LANG=en

USER node
EXPOSE 8082
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8082/health || exit 1
CMD [ "node", "backend/server.js" ]
