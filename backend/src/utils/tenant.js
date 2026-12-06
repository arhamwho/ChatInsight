const mongoose = require('mongoose')

function toObjectId(id) {
  if (!id) return null
  if (id instanceof mongoose.Types.ObjectId) return id
  return new mongoose.Types.ObjectId(String(id))
}

/** Scope every tenant query to the signed-in user. */
function ownerFilter(userId) {
  const owner = toObjectId(userId)
  if (!owner) throw new Error('ownerFilter requires a user id')
  return { owner }
}

function withOwner(match = {}, userId) {
  return { ...match, ...ownerFilter(userId) }
}

module.exports = { ownerFilter, withOwner, toObjectId }
