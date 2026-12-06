const mongoose = require('mongoose')
const logger = require('../utils/logger')

let memoryServer = null

function getConnectionState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting']
  return {
    readyState: mongoose.connection.readyState,
    status: states[mongoose.connection.readyState] || 'unknown',
    inMemory: Boolean(memoryServer),
  }
}

async function connectDB() {
  const uri = process.env.MONGODB_URI
  const useMemory =
    process.env.USE_MEMORY_DB === 'true' ||
    (!uri && process.env.NODE_ENV !== 'production')

  let connectionUri = uri

  if (!connectionUri && useMemory) {
    const { MongoMemoryServer } = require('mongodb-memory-server')
    memoryServer = await MongoMemoryServer.create()
    connectionUri = memoryServer.getUri()
    logger.info('[ChatInsight] Using in-memory MongoDB')
  }

  if (!connectionUri) {
    throw new Error(
      'MONGODB_URI is not set. Set MONGODB_URI or USE_MEMORY_DB=true for development.',
    )
  }

  await mongoose.connect(connectionUri)
  logger.info('[ChatInsight] MongoDB connected')
  return mongoose.connection
}

async function disconnectDB() {
  await mongoose.disconnect()
  if (memoryServer) {
    await memoryServer.stop()
    memoryServer = null
  }
}

module.exports = { connectDB, disconnectDB, getConnectionState }