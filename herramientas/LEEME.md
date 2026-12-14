# Herramientas externas

Aquí va `acts.jar` (ACTS Basic 1.0 del NIST), que no subo al repo porque pesa unos 10 MB.

Descarga gratis desde la página del NIST (Automated Combinatorial Testing for Software, "Downloadable Tools"):

```bash
curl -sL -o herramientas/acts.jar "https://csrc.nist.gov/csrc/media/Projects/automated-combinatorial-testing-for-software/documents/acts_basic_1.0%203.jar"
```

Necesita Java (lo probé con Java 1.8.0_401). Si no está el .jar, `scripts/combinatoria.js` usa los CSV que ACTS ya generó en `datos/combinatoria/`.
