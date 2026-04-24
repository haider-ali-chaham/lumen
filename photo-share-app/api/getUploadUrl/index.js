const { generateUploadSAS, getUser, hasRole } = require('../shared/db');
const { randomUUID } = require('crypto');

module.exports = async function (context, req) {
  const user = getUser(req);
  if (!hasRole(user, 'creator')) {
    context.res = { status: 403, body: { error: 'Only creators can upload.' } };
    return;
  }

  const { fileName, contentType } = req.body || {};
  if (!fileName || !contentType) {
    context.res = { status: 400, body: { error: 'fileName and contentType required.' } };
    return;
  }

  // Sanitise extension
  const ext = (fileName.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const blobName = `${Date.now()}-${randomUUID()}.${ext}`;

  try {
    const { uploadUrl, blobUrl } = generateUploadSAS(blobName);
    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: { uploadUrl, blobUrl, blobName }
    };
  } catch (err) {
    context.log.error('getUploadUrl error:', err);
    context.res = { status: 500, body: { error: err.message } };
  }
};
