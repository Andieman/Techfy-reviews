// posts.js — Backend (Express + Postgres) client

function getAPIBase(){ return window.API_BASE || ''; }
async function api(path, opts={}){
  const url = `${getAPIBase()}${path}`;
  const res = await fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  if(!res.ok) throw new Error((await res.json().catch(()=>({error:res.statusText}))).error || 'Request failed');
  return res.json();
}

function renderList(targetId, posts){
  const el = document.getElementById(targetId);
  if(!el) return;
  el.innerHTML = posts.map(p => `
    <li class="post">
      <article>
        ${p.thumbnail?.url ? `<div class="post-thumbnail"><img src="${p.thumbnail.url}" alt="${p.title}" /></div>` : ''}
        <div class="post-content">
          <h3 class="post-title"><a href="blog.html#${p.slug}">${p.title}</a></h3>
          <p class="post-meta">Posted on <time datetime="${p.date}">${new Date(p.date).toLocaleDateString()}</time></p>
          <p class="post-excerpt">${p.excerpt || ''}</p>
        </div>
      </article>
    </li>`).join('');
}

function startPollingList(targetId, limit){
  async function load(){
    try{
      const posts = await api(`/api/posts${limit?`?limit=${limit}`:''}`);
      renderList(targetId, posts);
    }catch(_){/* ignore */}
  }
  load();
  return setInterval(load, 10000);
}

async function fetchPostBySlug(slug){
  return api(`/api/posts/${encodeURIComponent(slug)}`);
}

async function renderPost(slug, targetId='post-view'){
  const el = document.getElementById(targetId);
  if(!el) return;
  try{
    const post = await fetchPostBySlug(slug);
    const imagesHtml = Array.isArray(post.images) && post.images.length
      ? `<div class="post-images">${post.images.map(img => `<img src="${img.url}" alt="Post image" class="post-image" />`).join('')}</div>`
      : '';
    el.style.display = 'block';
    el.innerHTML = `
      <h2 class="post-title">${post.title}</h2>
      <p class="post-meta">Posted on <time datetime="${post.date}">${new Date(post.date).toLocaleDateString()}</time></p>
      ${post.thumbnail?.url ? `<div class="post-hero-image"><img src="${post.thumbnail.url}" alt="${post.title}" /></div>` : ''}
      <div class="post-content">${String(post.content||'').split('\n').map(p=>`<p>${p}</p>`).join('')}</div>
      ${imagesHtml}`;
  }catch(e){
    el.style.display = 'block';
    el.innerHTML = '<p class="notice">Post not found.</p>';
  }
}

async function addPost({ title, date, content, thumbnailDataURL=null, imagesDataURLs=[] }){
  return api('/api/posts', { method:'POST', body: JSON.stringify({ title, date, content, thumbnailDataURL, imagesDataURLs }) });
}
async function deletePost(id){ return api(`/api/posts/${encodeURIComponent(id)}`, { method:'DELETE' }); }

let __authed = false;
function isAuthed(){ return __authed; }
async function login(email, password){ await api('/api/auth/login', { method:'POST', body: JSON.stringify({ email, password }) }); __authed = true; }
async function logout(){ await api('/api/auth/logout', { method:'POST' }); __authed = false; }
function onAuthChanged(cb){
  (async ()=>{ try{ const me = await api('/api/auth/me'); __authed = !!(me.authed && me.is_admin); }catch{ __authed=false; } cb && cb(__authed);} )();
}

function listenPostsForAdmin(cb){
  async function load(){ try{ const posts = await api('/api/posts'); cb(posts);}catch{} }
  load();
  return setInterval(load, 10000);
}

function listenMessagesForAdmin(cb){
  async function load(){ try{ const msgs = await api('/api/messages'); cb(msgs);}catch{} }
  load();
  return setInterval(load, 10000);
}

async function deleteMessage(id){ return api(`/api/messages/${encodeURIComponent(id)}`, { method:'DELETE' }); }

function renderRecentIfPresent(){ if(document.getElementById('post-list')) startPollingList('post-list',5); }
function renderArchiveIfPresent(){ if(document.getElementById('archive-list')) startPollingList('archive-list'); }

window.Blog = { addPost, renderPost, isAuthed, login, logout, onAuthChanged, listenPostsForAdmin, deletePost, listenMessagesForAdmin, deleteMessage };

document.addEventListener('DOMContentLoaded', ()=>{
  renderRecentIfPresent();
  renderArchiveIfPresent();
});
