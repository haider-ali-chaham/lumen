// ============================================
// feed.js — Photo grid, search, modal detail
// ============================================

let allPhotos = [];
let currentUser = null;

async function loadFeed() {
  const feed = document.getElementById('feed');
  try {
    allPhotos = await API.getPhotos();
    currentUser = await API.getUser();
    document.getElementById('photo-count').textContent = allPhotos.length;
    renderFeed(allPhotos);
  } catch (err) {
    feed.innerHTML = `<div class="empty-state"><h2>Couldn't load the gallery</h2><p>${err.message}</p></div>`;
  }
}

function renderFeed(photos) {
  const feed = document.getElementById('feed');
  if (!photos.length) {
    feed.innerHTML = `<div class="empty-state"><h2>No entries yet.</h2><p>Check back soon — the journal is waiting for its first chapter.</p></div>`;
    return;
  }

  feed.innerHTML = photos.map(p => {
    const rating = p.rating && p.rating.count
      ? (p.rating.sum / p.rating.count).toFixed(1)
      : '—';
    return `
      <article class="photo-card" data-id="${p.id}">
        <div class="image-wrap">
          <img src="${p.imageUrl}" alt="${escapeHtml(p.title)}" loading="lazy" />
        </div>
        <div class="meta">
          <h3 class="title">${escapeHtml(p.title)}</h3>
          <p class="caption">${escapeHtml(p.caption || '')}</p>
          <div class="footer">
            <span>${escapeHtml(p.location || '—')}</span>
            <span class="rating">★ ${rating}</span>
          </div>
        </div>
      </article>
    `;
  }).join('');

  feed.querySelectorAll('.photo-card').forEach(card => {
    card.addEventListener('click', () => openModal(card.dataset.id));
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// --- Search
document.getElementById('search-input')?.addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase().trim();
  if (!q) return renderFeed(allPhotos);
  const filtered = allPhotos.filter(p =>
    (p.title || '').toLowerCase().includes(q) ||
    (p.caption || '').toLowerCase().includes(q) ||
    (p.location || '').toLowerCase().includes(q) ||
    (p.people || []).some(x => x.toLowerCase().includes(q))
  );
  renderFeed(filtered);
});

// --- Modal
function openModal(id) {
  const photo = allPhotos.find(p => p.id === id);
  if (!photo) return;

  document.getElementById('modal-image').innerHTML =
    `<img src="${photo.imageUrl}" alt="${escapeHtml(photo.title)}" />`;

  const avgRating = photo.rating && photo.rating.count
    ? (photo.rating.sum / photo.rating.count).toFixed(1)
    : null;

  const starsHtml = [1, 2, 3, 4, 5].map(n => {
    const active = avgRating && n <= Math.round(avgRating);
    return `<span class="star${active ? ' active' : ''}" data-rating="${n}">★</span>`;
  }).join('');

  const commentsHtml = (photo.comments || []).length
    ? photo.comments.map(c => `
        <div class="comment">
          <div class="author">${escapeHtml(c.user)}</div>
          <div>${escapeHtml(c.text)}</div>
        </div>
      `).join('')
    : '<p style="color: var(--ink-mute); font-size: 0.9rem;">Be the first to respond.</p>';

  const peopleTags = (photo.people || []).map(p =>
    `<span class="tag">${escapeHtml(p)}</span>`).join('');

  document.getElementById('modal-details').innerHTML = `
    <h2>${escapeHtml(photo.title)}</h2>
    <p class="caption">${escapeHtml(photo.caption || '')}</p>
    <div class="tags">
      ${photo.location ? `<span class="tag location">📍 ${escapeHtml(photo.location)}</span>` : ''}
      ${peopleTags}
    </div>
    <div style="font-size:0.75rem; color:var(--ink-mute); text-transform:uppercase; letter-spacing:0.1em; margin-bottom:0.5rem;">
      By ${escapeHtml(photo.uploadedBy || 'unknown')} · ${new Date(photo.uploadedAt).toLocaleDateString()}
    </div>
    <div class="rating-row">
      <span style="font-size:0.8rem; text-transform:uppercase; letter-spacing:0.1em; color:var(--ink-soft); margin-right:0.5rem;">Your rating:</span>
      ${starsHtml}
      ${avgRating ? `<span style="margin-left:auto; font-size:0.85rem; color:var(--ink-mute);">${avgRating} (${photo.rating.count} votes)</span>` : ''}
    </div>
    <div class="comments">
      <h3>Responses</h3>
      <div id="comments-list">${commentsHtml}</div>
      ${currentUser ? `
        <form class="comment-form" id="comment-form">
          <input type="text" id="comment-input" placeholder="Leave a thoughtful note..." maxlength="300" required />
          <button type="submit" class="btn btn-primary" style="padding:0.75rem 1.25rem;">Post</button>
        </form>
      ` : `<p style="color: var(--ink-mute); font-size: 0.85rem; margin-top: 1rem;"><a href="/login.html" style="color: var(--accent); text-decoration: underline;">Sign in</a> to comment or rate.</p>`}
    </div>
  `;

  // Rating stars
  document.querySelectorAll('.modal-details .star').forEach(star => {
    star.addEventListener('click', async () => {
      if (!currentUser) return window.location.href = '/login.html';
      const rating = parseInt(star.dataset.rating);
      try {
        await API.ratePhoto(photo.id, rating);
        allPhotos = await API.getPhotos();
        renderFeed(allPhotos);
        openModal(photo.id); // refresh
      } catch (err) {
        alert(err.message);
      }
    });
  });

  // Comment form
  const form = document.getElementById('comment-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('comment-input');
      const text = input.value.trim();
      if (!text) return;
      try {
        await API.addComment(photo.id, text);
        allPhotos = await API.getPhotos();
        openModal(photo.id); // refresh
      } catch (err) {
        alert(err.message);
      }
    });
  }

  document.getElementById('modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

loadFeed();
