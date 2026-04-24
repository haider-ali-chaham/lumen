// ============================================
// creator.js — Upload form logic
// ============================================

const dropZone = document.getElementById('file-drop');
const fileInput = document.getElementById('file-input');
const preview = document.getElementById('preview');
const form = document.getElementById('upload-form');
const submitBtn = document.getElementById('submit-btn');
const statusEl = document.getElementById('status');

let selectedFile = null;

// Click to open file picker
dropZone.addEventListener('click', () => fileInput.click());

// Drag & drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});

fileInput.addEventListener('change', (e) => {
  if (e.target.files.length) handleFile(e.target.files[0]);
});

function handleFile(file) {
  if (!file.type.startsWith('image/')) {
    showStatus('Please choose an image file.', 'error');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showStatus('Image is too large — keep it under 5 MB.', 'error');
    return;
  }
  selectedFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    preview.innerHTML = `<img src="${e.target.result}" alt="preview" />`;
  };
  reader.readAsDataURL(file);
}

function showStatus(msg, type = 'success') {
  statusEl.textContent = msg;
  statusEl.className = `status show ${type}`;
  if (type === 'success') setTimeout(() => statusEl.classList.remove('show'), 4000);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!selectedFile) return showStatus('Please choose an image first.', 'error');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Publishing...';

  try {
    // 1. Ask API for a short-lived upload URL (SAS)
    showStatus('Requesting upload slot...', 'success');
    const { uploadUrl, blobUrl } = await API.getUploadUrl(selectedFile.name, selectedFile.type);

    // 2. Upload directly to Blob Storage via the SAS URL
    showStatus('Uploading image to storage...', 'success');
    const uploadResp = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'x-ms-blob-type': 'BlockBlob',
        'Content-Type': selectedFile.type
      },
      body: selectedFile
    });
    if (!uploadResp.ok) throw new Error('Image upload failed');

    // 3. Save metadata to Cosmos DB
    showStatus('Saving metadata...', 'success');
    const peopleRaw = document.getElementById('people').value.trim();
    await API.savePhoto({
      title: document.getElementById('title').value.trim(),
      caption: document.getElementById('caption').value.trim(),
      location: document.getElementById('location').value.trim(),
      people: peopleRaw ? peopleRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
      imageUrl: blobUrl
    });

    showStatus('Published! Redirecting to gallery...', 'success');
    setTimeout(() => window.location.href = '/', 1500);
  } catch (err) {
    showStatus(err.message, 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Publish entry';
  }
});
