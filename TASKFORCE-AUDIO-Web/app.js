const audio = document.getElementById('audio');
const fileInput = document.getElementById('fileInput');
const listEl = document.getElementById('trackList');
const emptyEl = document.getElementById('empty');
const titleEl = document.getElementById('trackTitle');
const artistEl = document.getElementById('trackArtist');
const indexEl = document.getElementById('trackIndex');
const playBtn = document.getElementById('play');
const seek = document.getElementById('seek');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const search = document.getElementById('search');
let tracks = [], current = -1, shuffle = false, repeat = false;

function fmt(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function details(file) {
  const name = file.name.replace(/\.[^.]+$/, '');
  const parts = name.split(' - ');
  return {title: parts.length > 1 ? parts.slice(1).join(' - ') : name,
          artist: parts.length > 1 ? parts[0] : 'Artista desconhecido'};
}
function addFiles(files) {
  [...files].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name))
    .forEach(file => tracks.push({...details(file), file, url: URL.createObjectURL(file)}));
  render();
  if (current < 0 && tracks.length) playTrack(0, false);
}
fileInput.addEventListener('change', e => { addFiles(e.target.files); fileInput.value = ''; });

function render() {
  document.getElementById('trackCount').textContent = String(tracks.length).padStart(2,'0');
  const q = search.value.trim().toLowerCase();
  const shown = tracks.map((t,i)=>({...t,i})).filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(q));
  emptyEl.hidden = tracks.length > 0;
  listEl.innerHTML = '';
  shown.forEach(t => {
    const row = document.createElement('button');
    row.className = `track-row ${t.i === current ? 'selected' : ''}`;
    row.type = 'button';
    row.innerHTML = `<span class="track-no">${String(t.i+1).padStart(2,'0')}</span><span class="track-meta"><strong></strong><small></small></span><span class="row-play">${t.i === current && !audio.paused ? 'Ⅱ' : '▶'}</span>`;
    row.querySelector('strong').textContent = t.title;
    row.querySelector('small').textContent = t.artist;
    row.addEventListener('click', () => playTrack(t.i));
    listEl.appendChild(row);
  });
}
function playTrack(i, autoplay=true) {
  if (!tracks.length || i < 0 || i >= tracks.length) return;
  current = i;
  audio.src = tracks[i].url;
  titleEl.textContent = tracks[i].title;
  artistEl.textContent = tracks[i].artist;
  indexEl.textContent = `TRACK ${String(i+1).padStart(2,'0')} / ${String(tracks.length).padStart(2,'0')}`;
  if (autoplay) audio.play().then(()=>playBtn.textContent='Ⅱ').catch(()=>playBtn.textContent='▶');
  else playBtn.textContent = '▶';
  render();
}
function toggle() {
  if (current < 0) { if (tracks.length) playTrack(0); return; }
  if (audio.paused) audio.play().then(()=>playBtn.textContent='Ⅱ').catch(()=>{});
  else { audio.pause(); playBtn.textContent='▶'; }
}
function next() {
  if (!tracks.length) return;
  let n = shuffle ? Math.floor(Math.random()*tracks.length) : current+1;
  if (n >= tracks.length) n = repeat ? 0 : -1;
  if (n >= 0) playTrack(n);
  else { audio.pause(); playBtn.textContent='▶'; }
}
document.getElementById('play').addEventListener('click', toggle);
document.getElementById('next').addEventListener('click', next);
document.getElementById('prev').addEventListener('click', ()=> {
  if (audio.currentTime > 3) audio.currentTime = 0;
  else if (current > 0) playTrack(current-1);
});
document.getElementById('shuffle').addEventListener('click', e => {
  shuffle = !shuffle; e.currentTarget.classList.toggle('active', shuffle);
});
document.getElementById('repeat').addEventListener('click', e => {
  repeat = !repeat; e.currentTarget.classList.toggle('active', repeat);
});
document.getElementById('clear').addEventListener('click', ()=> {
  tracks.forEach(t=>URL.revokeObjectURL(t.url));
  tracks=[]; current=-1; audio.pause(); audio.removeAttribute('src'); audio.load();
  titleEl.textContent='Nenhuma faixa selecionada'; artistEl.textContent='Adiciona música à biblioteca';
  indexEl.textContent='TRACK 00 / 00'; playBtn.textContent='▶'; render();
});
search.addEventListener('input', render);
document.getElementById('volume').addEventListener('input', e => {
  audio.volume = Number(e.target.value);
  document.getElementById('volumeValue').textContent = `${Math.round(audio.volume*100)}%`;
});
audio.volume=.8;
audio.addEventListener('timeupdate', ()=>{
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    seek.value = String(Math.round(audio.currentTime/audio.duration*1000));
    currentTimeEl.textContent=fmt(audio.currentTime);
  }
});
audio.addEventListener('loadedmetadata', ()=>durationEl.textContent=fmt(audio.duration));
seek.addEventListener('input', ()=> {
  if (Number.isFinite(audio.duration)) audio.currentTime=(Number(seek.value)/1000)*audio.duration;
});
audio.addEventListener('play', ()=>{playBtn.textContent='Ⅱ';render();});
audio.addEventListener('pause', ()=>{playBtn.textContent='▶';render();});
audio.addEventListener('ended', next);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', ()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
}
render();
