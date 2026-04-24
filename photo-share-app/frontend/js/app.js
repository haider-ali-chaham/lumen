// ============================================
// app.js — Shared utilities across all pages
// ============================================

const API = {
  async getUser() {
    try {
      const res = await fetch('/.auth/me');
      const data = await res.json();
      return data.clientPrincipal; // null if not signed in
    } catch {
      return null;
    }
  },

  async getPhotos(query = '') {
    const url = query ? `/api/getPhotos?q=${encodeURIComponent(query)}` : '/api/getPhotos';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch photos');
    return res.json();
  },

  async getUploadUrl(fileName, contentType) {
    const res = await fetch('/api/getUploadUrl', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, contentType })
    });
    if (!res.ok) throw new Error('Not authorised to upload');
    return res.json(); // { uploadUrl, blobUrl }
  },

  async savePhoto(photo) {
    const res = await fetch('/api/savePhoto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(photo)
    });
    if (!res.ok) throw new Error('Failed to save photo metadata');
    return res.json();
  },

  async addComment(photoId, text) {
    const res = await fetch('/api/addComment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoId, text })
    });
    if (!res.ok) throw new Error('Sign in to comment');
    return res.json();
  },

  async ratePhoto(photoId, rating) {
    const res = await fetch('/api/ratePhoto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoId, rating })
    });
    if (!res.ok) throw new Error('Sign in to rate');
    return res.json();
  }
};

// Populate header with current user state
async function renderAuthUI() {
  const user = await API.getUser();
  const slot = document.getElementById('auth-slot');
  const creatorLink = document.getElementById('creator-link');

  if (!user) {
    if (slot) slot.innerHTML = '<a href="/login.html">Sign In</a>';
    if (creatorLink) creatorLink.style.display = 'none';
    return null;
  }

  const isCreator = user.userRoles && user.userRoles.includes('creator');
  const name = user.userDetails || 'user';

  if (slot) {
    slot.innerHTML = `
      <div class="user-badge">
        <span>${name}</span>
        ${isCreator ? '<span class="role">Creator</span>' : ''}
        <a href="/.auth/logout?post_logout_redirect_uri=/" title="Sign out" style="margin-left:0.5rem;">↗</a>
      </div>
    `;
  }

  if (creatorLink && isCreator) creatorLink.style.display = '';

  return user;
}

document.addEventListener('DOMContentLoaded', renderAuthUI);
