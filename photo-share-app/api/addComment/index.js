const { getContainer, getUser } = require('../shared/db');

module.exports = async function (context, req) {
  const user = getUser(req);
  if (!user) {
    context.res = { status: 401, body: { error: 'Sign in to comment.' } };
    return;
  }

  const { photoId, text } = req.body || {};
  if (!photoId || !text) {
    context.res = { status: 400, body: { error: 'photoId and text required.' } };
    return;
  }

  try {
    const container = await getContainer();
    const { resource: photo } = await container.item(photoId, photoId).read();
    if (!photo) {
      context.res = { status: 404, body: { error: 'Photo not found.' } };
      return;
    }

    photo.comments = photo.comments || [];
    photo.comments.push({
      user: user.userDetails,
      userId: user.userId,
      text: String(text).slice(0, 300),
      timestamp: new Date().toISOString()
    });

    const { resource: updated } = await container.item(photoId, photoId).replace(photo);
    context.res = { status: 200, body: updated };
  } catch (err) {
    context.log.error('addComment error:', err);
    context.res = { status: 500, body: { error: err.message } };
  }
};
