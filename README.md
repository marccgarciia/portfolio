# Portfolio · Marc García-Cuevas

Web personal en tres llengües (català, castellà i anglès), publicada amb GitHub Pages a
**[marccgarciia.com](https://marccgarciia.com)**.

És una web estàtica: HTML, CSS i JavaScript sense framework ni *bundler*. El català és
l'idioma de treball i les versions en castellà i anglès es generen a partir d'ell.

## Estructura

```
index.html            Portada en català (generada)
es/index.html         Versió en castellà (generada)
en/index.html         Versió en anglès (generada)
404.html              Pàgina d'error (CA/ES/EN segons la ruta)
css/brand.css         Tots els estils
js/brand.js           Animacions i interaccions (scroll, globus, quadrícula, cursor, menú…)
js/lenis.min.js       Scroll suau (Lenis), tercers
media/                Imatges, vídeos i pòsters
tools/master-ca.html  Contingut font en català (aquí s'editen els textos i seccions)
tools/build-site.py   Generador: tradueix el màster i escriu les tres pàgines
CNAME, robots.txt, sitemap.xml, favicons
```

> **Els tres `index.html` es generen: no s'editen a mà.**

## Com treballar-hi

1. Edita `tools/master-ca.html` (contingut), `css/brand.css` o `js/brand.js`.
2. Si hi ha textos nous, afegeix-ne la traducció a `DICT_RAW` dins de `tools/build-site.py`
   (format `català ⇒ castellà ⇒ anglès`). Els textos que són iguals en tots els idiomes
   (noms propis, marques…) van al conjunt `SAME`.
3. Regenera les pàgines:

   ```bash
   python3 tools/build-site.py
   ```

   El script avisa si falta alguna traducció (i falla) i, amb `--dry`, comprova sense escriure.
4. Prova-ho en local:

   ```bash
   python3 -m http.server 8780
   ```

   i obre `http://localhost:8780/` (`/es/`, `/en/`).

## Mèdia

- Els vídeos dels projectes (`web*-u.mp4`) són gravacions de la web real a 1600×1000, sense so,
  amb un pòster `.jpg` del mateix nom. Es carreguen només quan arriben a la pantalla.
- Les imatges que depenen de l'idioma porten el sufix `-ca`, `-es` o `-en`; al màster s'escriu
  `{lang}` i el generador el substitueix.

## Branques

- `main` és el que està publicat.
- `develop` és la branca de treball: es fusiona a `main` quan una versió està revisada.
- `experiments` guarda proves que no s'han publicat però que es volen conservar per si algun dia
  s'hi torna (ara mateix: l'explosió de partícules del títol del hero). Cada prova és un commit
  amb el seu missatge; per recuperar-ne una: `git cherry-pick <commit>`.
- `portfolio-v1` és el portfolio antic, conservat com a arxiu.
