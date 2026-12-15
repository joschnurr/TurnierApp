// Einstieg der Oberfläche. __TURNIER_STAND__ setzt der Build (Version, Commit, Datum).
/* global __TURNIER_STAND__ */
const stand = typeof __TURNIER_STAND__ === 'object' ? __TURNIER_STAND__ : { version: '', commit: '', datum: '' };
const app = document.getElementById('app');
app.innerHTML = `<h1>TurnierApp</h1><p class="stand">Version ${stand.version}</p>`;
