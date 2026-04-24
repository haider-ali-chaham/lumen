const { getContainer } = require('../shared/db');

module.exports = async function (context, req) {
  try {
    const container = await getContainer();
    const query = req.query.q;

    let querySpec;
    if (query) {
      querySpec = {
        query: 'SELECT * FROM c WHERE CONTAINS(LOWER(c.title), @q) OR CONTAINS(LOWER(c.caption), @q) OR CONTAINS(LOWER(c.location), @q) ORDER BY c.uploadedAt DESC',
        parameters: [{ name: '@q', value: query.toLowerCase() }]
      };
    } else {
      querySpec = {
        query: 'SELECT * FROM c ORDER BY c.uploadedAt DESC'
      };
    }

    const { resources } = await container.items.query(querySpec).fetchAll();

    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: resources
    };
  } catch (err) {
    context.log.error('getPhotos error:', err);
    context.res = { status: 500, body: { error: err.message } };
  }
};
