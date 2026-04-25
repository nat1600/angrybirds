#  Angry Birds — p5.js

Clon del clásico juego **Angry Birds** desarrollado con **p5.js** y un motor de física propio. Lanza pájaros con la catapulta, destruye estructuras y elimina todos los cerdos para ganar, hecho para la materia de computación visual.

---

## Cómo jugar

| Acción | Control |
|---|---|
| Apuntar | Mover el mouse |
| Lanzar | Clic izquierdo |
| Activar poder especial | `SPACE` |
| Cambiar al Nivel 1 | Tecla `1` |
| Cambiar al Nivel 2 | Tecla `2` |
| Cambiar al Nivel 3 | Tecla `3` |

También puedes seleccionar el nivel desde el **panel lateral** haciendo clic en los botones.


---

##  Niveles

| Nivel | Nombre | Descripción |
|---|---|---|
| 1 | Las Torres | Estructuras de madera apiladas |
| 2 | La Pirámide | Construcción piramidal con cerdos protegidos |
| 3 | El Castillo | Fortaleza con múltiples materiales y cerdos |

---

## Materiales de las estructuras

- **Madera** — resistencia media
- **Cristal** — frágil, se rompe fácilmente
- **Roca** — muy resistente al impacto

---

## Instalación y ejecución

### Requisitos

- Navegador moderno (Chrome, Firefox, Edge)
- [p5.js](https://p5js.org/) (incluido vía CDN o local)

### Pasos

```bash
# Clona el repositorio
git clone https://github.com/nat1600/angrybirds.git

# Entra a la carpeta
cd angrybirds

# Abre index.html en tu navegador
# (o usa un servidor local para evitar restricciones CORS)
npx serve .
```

> **Nota:** algunos assets se cargan desde rutas relativas (`assets/`), por lo que se recomienda usar un servidor local en lugar de abrir el archivo directamente.

---

## 📁 Estructura del proyecto

```
angrybirds/
├── assets/              # Imágenes del juego
│   ├── sky.png
│   ├── red.jpg
│   ├── samantha.png
│   ├── yellow.png
│   ├── bomb.png
│   ├── pig.png
│   ├── catapult.png
│   ├── box.png
│   ├── glass.jpg
│   └── rock.jpeg
├── core/
│   └── game.js          # Motor principal del juego
├── levels/
│   ├── levels1.js       # Nivel 1 — Las Torres
│   ├── levels2.js       # Nivel 2 — La Pirámide
│   └── levels3.js       # Nivel 3 — El Castillo
├── sketch.js            # Sketch principal de p5.js
└── index.html           # Punto de entrada
```

---

##  Características técnicas

- **Motor de física propio** — simulación de gravedad, colisiones, elasticidad e inercia
- **Sistema de partículas** — explosiones de color al eliminar cerdos o destruir bloques
- **Panel lateral dinámico** — muestra cola de pájaros, contador de cerdos y selector de niveles
- **Overlay de victoria/derrota** — animación con escala y desvanecimiento
- **Responsive** — se adapta al tamaño de la ventana del navegador

---

## 👥 Integrantes

| | Nombre |
|---|---|
| 🔴 | Juan Steban Acevedo Salinas |
| 🔵 | Juan Pablo Ovalle Gomez |
| 🟡 | Karem Nataly Sierra Molina |
| 🟢 | Fabio Esteban Murcia Martínez |

---

##  Licencia

Proyecto académico desarrollado con fines educativos. Los assets visuales del juego son referencias al juego original **Angry Birds** de Rovio Entertainment.
