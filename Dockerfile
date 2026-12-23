# TensorGrid MCP server (stdio)
# Runs the published stdio server from ./mcp. Used by directory build checks such as Glama.
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install runtime dependencies first so the layer is cached across source changes.
COPY mcp/package.json ./mcp/package.json
RUN cd mcp && npm install --omit=dev --no-package-lock --no-audit --no-fund && npm cache clean --force

COPY mcp/index.js mcp/tools.js mcp/package.json ./mcp/

USER node
ENTRYPOINT ["node", "mcp/index.js"]
