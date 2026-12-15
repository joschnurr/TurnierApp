// Einstieg im Browser. __TURNIER_STAND__ setzt der Build (Version, Commit, Datum).
/* global __TURNIER_STAND__ */
import { starteApp } from './ui/app.js';

const stand = typeof __TURNIER_STAND__ === 'object' ? __TURNIER_STAND__ : { version: '', commit: '', datum: '' };
starteApp(window, { dienste: { stand } });
