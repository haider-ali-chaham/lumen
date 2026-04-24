const { getContainer, getUser } = require('../shared/db');

module.exports = async function (context, req) {
  const user = getUser(req);
  if (!user) {
    context.res = { status: 401, body: { error: 'Sign in to rate.' } };
    return;
  }

  const { photoId, rating } = req.body || {};
  const numRating = parseInt(rating);
  if (!photoId || !numRating || numRating < 1 || numRating > 5) {
    context.res = { status: 400, body: { error: 'photoId and rating (1-5) required.' } };
    return;
  }

  try {
    const container = await getContainer();
    const { resource: photo } = await container.item(photoId, photoId).read();
    if (!photo) {
      context.res = { status: 404, body: { error: 'Photo not found.' } };
      return;
    }

    photo.ratings = photo.ratings || {}; // map of userId -> rating, prevents double-voting
    const previous = photo.ratings[user.userId];
    photo.ratings[user.userId] = numRating;

    if (!photo.rating) photo.rating = { sum: 0, count: 0 };
    if (previous) {
      photo.rating.sum = photo.rating.sum - previous + numRating;
    } else {
      photo.rating.sum += numRating;
      photo.rating.count += 1;
    }

    const { resource: updated } = await container.item(photoId, photoId).replace(photo);
    context.res = { status: 200, body: updated };
  } catch (err) {
    context.log.error('ratePhoto error:', err);
    context.res = { status: 500, body: { error: err.message } };
  }
};
