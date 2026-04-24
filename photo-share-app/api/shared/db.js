// ============================================
// shared/db.js — Cosmos DB + Blob client helpers
// ============================================

const { CosmosClient } = require('@azure/cosmos');
const {
  BlobServiceClient,
  StorageSharedKeyCredential,
  generateBlobSASQueryParameters,
  BlobSASPermissions
} = require('@azure/storage-blob');

let _container = null;
async function getContainer() {
  if (_container) return _container;
  const client = new CosmosClient({
    endpoint: process.env.COSMOS_ENDPOINT,
    key: process.env.COSMOS_KEY
  });
  const { database } = await client.databases.createIfNotExists({
    id: process.env.COSMOS_DATABASE || 'lumen'
  });
  const { container } = await database.containers.createIfNotExists({
    id: process.env.COSMOS_CONTAINER || 'photos',
    partitionKey: { paths: ['/id'] }
  });
  _container = container;
  return container;
}

function getSharedKeyCredential() {
  return new StorageSharedKeyCredential(
    process.env.BLOB_ACCOUNT_NAME,
    process.env.BLOB_ACCOUNT_KEY
  );
}

function getBlobService() {
  return BlobServiceClient.fromConnectionString(process.env.BLOB_CONNECTION_STRING);
}

function generateUploadSAS(blobName) {
  const cred = getSharedKeyCredential();
  const containerName = process.env.BLOB_CONTAINER || 'photos';
  const accountName = process.env.BLOB_ACCOUNT_NAME;

  const expiresOn = new Date();
  expiresOn.setMinutes(expiresOn.getMinutes() + 15);

  const sas = generateBlobSASQueryParameters({
    containerName,
    blobName,
    permissions: BlobSASPermissions.parse('cw'), // create + write
    startsOn: new Date(new Date().valueOf() - 60 * 1000),
    expiresOn,
    protocol: 'https'
  }, cred).toString();

  const baseUrl = `https://${accountName}.blob.core.windows.net/${containerName}/${blobName}`;
  return { uploadUrl: `${baseUrl}?${sas}`, blobUrl: baseUrl };
}

// Parse the client principal header that Static Web Apps injects
function getUser(req) {
  const header = req.headers['x-ms-client-principal'];
  if (!header) return null;
  try {
    const decoded = Buffer.from(header, 'base64').toString('ascii');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function hasRole(user, role) {
  return user && Array.isArray(user.userRoles) && user.userRoles.includes(role);
}

module.exports = {
  getContainer,
  generateUploadSAS,
  getUser,
  hasRole,
  getBlobService
};
