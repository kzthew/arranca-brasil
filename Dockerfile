FROM node:20-alpine
WORKDIR /app
COPY . .
ENV PORT=7860
ENV DADOS=/tmp/dados
EXPOSE 7860
CMD ["node","servidor.js"]
