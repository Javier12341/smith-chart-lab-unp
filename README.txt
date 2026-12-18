```markdown
# Smith Chart Lab — UNP EE3405

Laboratorio virtual interactivo de la **Carta de Smith**, **onda estacionaria**, **práctica guiada** y **líneas de transmisión**, correspondiente a la Unidad III (Semana 13) del sílabo **EE3405 Teoría de Campos Electromagnéticos**, Facultad de Ciencias, Universidad Nacional de Piura.

## Pestañas

1. **Laboratorio** — Carta de Smith, impedancia de carga en Ω y normalizada, distancia d, solución analítica de stub (dos soluciones), solución paso a paso, exportación PNG.
2. **Onda estacionaria** — v(d,t) instantáneo, envolvente ±|V(d)|, incidente y reflejada, Vmax/Vmin, comparación con stub.
3. **Práctica guiada** — el alumno ingresa d y l y el sistema verifica.
4. **Líneas de transmisión** — parámetros de la línea, esquema, cálculos, carta pequeña con lugar geométrico de Z_in(d), gráficas |V(d)| y |I(d)|, transformador de cuarto de onda y accesos rápidos (corto, abierto, adaptada).

## Estructura

```
smith-chart-lab-unp/
├── index.html
├── README.md
└── assets/
    ├── css/styles.css
    └── js/
        ├── math.js
        ├── presets.js
        ├── chart.js
        ├── wave.js
        ├── ui.js
        ├── export.js
        ├── lines.js
        └── main.js
```

## Publicación en Render (Static Site)

1. Sube el repositorio a GitHub (`smith-chart-lab-unp`).
2. Render → New → Static Site → conectar repo.
3. Branch `main` · Build Command vacío · Publish Directory `.`.
4. Render publica `index.html` (en la raíz) en una URL pública.

## Referencias

- Sadiku & Kulkarni, *Principles of Electromagnetics*, 7.ª ed., 2020.
- Cheng, *Field and Wave Electromagnetics*, 2.ª ed., 1992.
- Balanis, *Antenna Theory: Analysis and Design*, 4.ª ed., 2016.
```