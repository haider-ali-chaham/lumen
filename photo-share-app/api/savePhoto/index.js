const { getContainer, getUser, hasRole } = require('../shared/db');
const { randomUUID } = require('crypto');

module.exports = async function (context, req) {
  const user = getUser(req);
  if (!hasRole(user, 'creator')) {
    context.res = { status: 403, body: { error: 'Only creators can publish.' } };
    return;
  }

  const { title, caption, location, people, imageUrl } = req.body || {};
  if (!title || !imageUrl) {
    context.res = { status: 400, body: { error: 'title and imageUrl required.' } };
    return;
  }

  const photo = {
    id: randomUUID(),
    title: String(title).slice(0, 100),
    caption: String(caption || '').slice(0, 500),
    location: String(location || '').slice(0, 100),
    people: Array.isArray(people) ? people.slice(0, 10) : [],
    imageUrl,
    uploadedBy: user.userDetails,
    uploadedById: user.userId,
    uploadedAt: new Date().toISOString(),
    rating: { sum: 0, count: 0 },
    comments: []
  };

  try {
    const container = await getContainer();
    const { resource } = await container.items.create(photo);
    context.res = {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
      body: resource
    };
  } catch (err) {
    context.log.error('savePhoto error:', err);
    context.res = { status: 500, body: { error: err.message } };
  }
};
