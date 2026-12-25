# Adivina la Canción · Stem Party (猜歌派對)

[繁體中文](README.md) | [简体中文](README.zh-CN.md) | [English](README.en.md) | [日本語](README.ja.md) | [Français](README.fr.md) | **Español**

Un juego de adivinar canciones para fiestas. Una IA separa una canción en cuatro pistas: **🥁 batería, 🎸 bajo, 🎹 acompañamiento, 🎤 voz**. El presentador las va añadiendo de una en una y gana quien adivine el título primero. El presentador da los puntos y la partida termina con una entrega de premios.

- Busca canciones por título (avances de iTunes de 30 segundos) o sube tus propios archivos de audio para jugar con canciones completas
- La separación funciona por completo en tu ordenador: sin nube, sin pagar y sin subir tu audio a ningún sitio
- Marcador, repaso de canciones anteriores, podio (1.º, 2.º y 3.º puesto más premios especiales) y diseño vertical para móvil
- Interfaz en 6 idiomas: 繁體中文, 简体中文, English, 日本語, Français, Español (menú arriba a la derecha)

| Elegir | Adivinar |
|---|---|
| ![Elegir](docs/home.en.png) | ![Adivinar](docs/stage.en.png) |
| **Respuesta** | **Premios** |
| ![Respuesta](docs/reveal.en.png) | ![Premios](docs/awards.en.png) |

<sub>Capturas de la interfaz en inglés. Las portadas de los álbumes están ocultas.</sub>

## La demo en línea es distinta a propósito de este repositorio

Si no quieres instalar nada, prueba primero en **https://party.runningmumu.com**. Es una demo que el autor ejecuta en su propio ordenador, y **difiere a propósito** del código de aquí:

| | Versión de GitHub (la instalas tú) | Demo en línea |
|---|---|---|
| Canciones | Avances de 30 s de iTunes + tus propios archivos de audio | Solo avances de 30 s de iTunes |
| Borrar canciones / vaciar la biblioteca | Sí | No |
| Biblioteca | Solo tuya | Compartida por todos los visitantes: verás canciones que añadieron otros |
| Disponibilidad | Siempre | Solo mientras el ordenador del autor esté encendido; puede desaparecer en cualquier momento |

La subida está desactivada para que desconocidos no puedan subir audio con derechos de autor; el borrado, para que nadie vacíe la biblioteca compartida. El código de la demo no está en este repositorio. Para canciones completas y tu propia biblioteca, instálalo como se explica abajo.

## Requisitos

La separación usa el modelo de IA de código abierto [Demucs](https://github.com/facebookresearch/demucs) (htdemucs). **Se ejecuta en tu propio ordenador** y no llama a ningún servicio de IA en la nube.

- Instala primero **Python 3.10 o superior** y **ffmpeg**
  - macOS: `brew install python ffmpeg` (también se recomienda `brew install uv` para instalar más rápido)
  - Windows: `winget install Python.Python.3.12` y `winget install ffmpeg`
  - Linux: instala `python3`, `python3-venv` y `ffmpeg` con tu gestor de paquetes
- El primer arranque descarga unos **1 GB** de entorno y modelos (PyTorch + Demucs). Después no hay que descargar nada más.
- Velocidad de separación:
  - **Chip de Apple (serie M) o tarjeta NVIDIA**: unos **10–30 segundos** por canción
  - **Solo CPU**: más lento. La velocidad en CPU no se ha medido; «1–3 minutos por canción» es una estimación.
  - El programa elige solo cuál usar, no hay nada que configurar.

## Cómo arrancarlo

- **macOS**: haz doble clic en `start.command` en el Finder. Si macOS lo bloquea la primera vez, clic derecho → «Abrir».
- **Windows**: haz doble clic en `start.bat`.
- **Linux**: ejecuta `./start.command` en una terminal.

Se abre http://127.0.0.1:8765/ en el navegador. No cierres la ventana de la terminal: si la cierras, el servidor se detiene. El servidor solo acepta conexiones de este ordenador; otros dispositivos de la red no pueden conectarse.

## ¿No sabes instalarlo? Deja que lo haga una IA

Si usas un asistente de IA que puede manejar tu ordenador (Claude Code, Codex, Cursor, etc.), pégale este bloque completo:

```text
Instala y arranca «Stem Party (猜歌派對)» en este ordenador: https://github.com/sam20503/stem-party

1. Detecta mi sistema operativo (macOS / Windows / Linux) y explícame con palabras sencillas lo que vas a hacer.
2. Comprueba si tengo git, Python 3.10+ y ffmpeg. Si falta algo, dime qué hay que instalar y cómo,
   e instálalo solo cuando yo esté de acuerdo (Homebrew en macOS, winget en Windows, el gestor de paquetes en Linux).
3. Clona el repositorio en una carpeta stem-party dentro de mi carpeta Documentos.
4. Arráncalo: ./start.command en macOS/Linux, start.bat en Windows.
   La primera vez descarga unos 1 GB de entorno y modelos de IA: hazlo en segundo plano y dime más o menos cuánto hay que esperar.
5. Cuando el servidor esté funcionando, abre http://127.0.0.1:8765/ y explícame cómo arrancarlo yo solo la próxima vez
   (qué archivo abrir con doble clic, y que la ventana de la terminal debe quedarse abierta).
6. Si algo falla, lee el error e intenta arreglarlo tú primero; si no puedes, dime con palabras sencillas dónde se ha atascado.
No subas ningún archivo de música de mi ordenador y no cambies nada fuera de esta carpeta (salvo instalar el software necesario).
```

## Cómo se juega

La pantalla de inicio te guía en tres pasos:

1. **Elegir**
   - **Buscar**: escribe una canción o artista → ▶ para escuchar → «＋ Añadir». Se usa el **avance de 30 segundos de iTunes** (normalmente el estribillo). La tienda de iTunes sigue el idioma de la interfaz (Español = España, English = EE. UU., Français = Francia, 日本語 = Japón, 繁中 = Taiwán, 简中 = China). Solo se envía a iTunes el texto que buscas. Las canciones ya añadidas no vuelven a salir en los resultados.
   - **Subir**: para jugar con canciones completas, arrastra tus archivos de audio (60 segundos por ronda). El título y el artista salen de las etiquetas del archivo o, si no tiene, de su nombre (`Artista - Título.mp3`).
   - Pasa el ratón por una tarjeta para ver sus herramientas: ▶ escuchar, ✏️ renombrar, ⏱ cambiar el inicio, 🔤 buscar el título en chino, 🗑 eliminar.
   - «Más herramientas»: recuperar de golpe el título chino de canciones chinas con nombre en inglés (en la tienda iTunes de Taiwán, comparando la duración), marcar todo como no jugado o vaciar la biblioteca.
2. **Jugadores**: escribe un nombre y pulsa Intro. ¿Sin puntos? Salta este paso.
3. **Jugar**: empieza solo la batería → ¿nadie la sabe? «➕ Añadir pista» → clic en el nombre de quien acierte (+1) → «🎉 Revelar» → «Siguiente».
   «❓ Cómo se juega» (arriba a la derecha) abre la chuleta del presentador. Haz clic en una pista que suena a la izquierda para silenciar solo esa.

| Tecla | Acción |
|---|---|
| → / ← | Añadir / quitar pista (tras revelar puedes ir hacia atrás pista a pista) |
| Intro | Revelar; con la tarjeta de respuesta abierta = siguiente canción |
| 1–9 | Acierta el jugador N (pulsa otra vez para deshacer) |
| N / B | Canción siguiente / anterior |
| Espacio | Pausa / seguir |
| G | Premios |
| R | Reiniciar el fragmento |
| F | Pantalla completa |
| Esc | Cerrar la tarjeta de respuesta / volver al menú |
| ? | Chuleta del presentador |

**Puntos**: cada ronda registra quién acertó y en qué pista. La clasificación va por número de aciertos; en caso de empate gana quien acertó antes de media. Premios especiales: Oído de oro (más canciones acertadas solo con la batería), La más difícil y Todos a cantar. Los puntos se guardan en el navegador y no se pierden al recargar.

## Responder con el móvil

Los jugadores pueden responder desde su propio móvil y sumar puntos solos: el anfitrión ya no tiene que tocar nombres.

1. Arranca con `--lan`: `./start.command --lan` en macOS/Linux, `start.bat --lan` en Windows. Los móviles y el ordenador deben estar en la misma Wi-Fi.
2. En el paso 2 (Añadir jugadores), pulsa «Abrir sala». Aparecen un código QR y un código de 4 caracteres. Durante el juego, el botón «📱 código» arriba a la derecha muestra el QR en grande.
3. Los jugadores lo escanean, escriben su nombre y se unen; aparecen solos en la lista de jugadores.
4. En cada canción, los móviles muestran varios títulos (el correcto y otras canciones de tu lista). Al tocar uno se ve al instante si acertaron. Los aciertos suman solos, con el número de pista de ese momento; un fallo bloquea esa canción para ese jugador. El anfitrión puede seguir tocando nombres para sumar o quitar puntos.

- Las opciones salen de tu lista, así que necesitas al menos 2 canciones para que aparezcan.
- Con `--lan`, cualquiera en la misma red puede entrar en la herramienta (incluido subir y borrar). Úsalo solo en casa o en una red de confianza.
- Las salas solo existen en memoria; si reinicias el servidor, abre una nueva. No hay cuentas ni servicios en la nube.

## Compartir la tarjeta de resultados

Al terminar la entrega de premios, pulsa «📸 Compartir tarjeta de resultados» para crear una imagen vertical de 1080×1920 (tamaño de historia de Instagram) con los mejores jugadores y sus puntos.
En el móvil se abre directamente el menú de compartir; en el ordenador se descarga un PNG.

## ¿Por qué no Spotify o Apple Music?

Ambos servicios solo reproducen canciones completas en sus reproductores oficiales, protegidos con DRM: una página web no puede obtener el audio, así que no se puede separar. Además, desde finales de 2024 Spotify ya no da enlaces de avance a las aplicaciones nuevas. Solo se pueden separar los avances de 30 segundos de iTunes y tus propios archivos.

## Archivos

- `server.py`: servidor local (solo 127.0.0.1; con `--lan` se pueden conectar los móviles de tu red) y cola de separación
- `web/index.html`: inicio en tres pasos, escenario de juego y premios (sin dependencias de front-end)
- `web/i18n.js`: los seis idiomas de la interfaz. Añade `?lang=es` (o `en`, `fr`, `ja`, `zh-TW`, `zh-CN`) a la dirección para elegir uno
- `rooms.py`: las salas para responder con el móvil (en memoria)
- `web/play.html`: la página de los jugadores en el móvil
- `web/room.js`, `web/qr.js`, `web/card.js`, `web/i18n-room.js`: sala y QR del anfitrión, tarjeta de resultados y los seis idiomas de ambas funciones
- `docs/`: capturas de este README
- `start.command` / `start.bat` / `requirements.txt`: arranque e instalación
- `demo/`: scripts para capturas y vídeo de demostración (opcional; necesita Node.js y el Chromium de Playwright)
- `songs/`: se crea al usar la app. Guarda tus archivos de audio y las pistas separadas; **no está bajo control de versiones**

## Aviso legal

> Esta traducción es solo orientativa. En caso de discrepancia, prevalece la [versión en inglés](README.en.md).

- Este proyecto es solo para entretenimiento **personal, privado y no comercial**. Se ofrece «tal cual», sin garantías de ningún tipo, expresas o implícitas. El autor no se hace responsable de ningún daño o conflicto derivado de su uso.
- Este proyecto **no incluye música**. Los derechos de las canciones que subas o descargues, de las pistas separadas y de las grabaciones o vídeos que hagas pertenecen a sus titulares. Eres el único responsable de comprobar si tienes derecho a usarlas.
- Las pistas separadas son obras derivadas de las grabaciones originales. Usarlas en una fiesta privada es cosa tuya, pero **no las distribuyas, subas, emitas en directo ni uses con fines comerciales**.
- La búsqueda usa la API pública iTunes Search de Apple. Según las condiciones de Apple, los avances son solo para uso promocional. Respeta las [condiciones de Apple](https://performance-partners.apple.com/search-api) y el límite de unas 20 búsquedas por minuto.
- Este proyecto **no está afiliado, respaldado ni patrocinado** por Apple, Spotify, Meta (desarrollador de Demucs) ni ninguna discográfica o artista. Las marcas mencionadas pertenecen a sus propietarios.

## Derechos de autor y licencia

Copyright © 2026 sam20503

El código se publica con [licencia MIT](LICENSE): puedes usarlo, modificarlo, redistribuirlo y usarlo comercialmente siempre que conserves el aviso de copyright y el texto de la licencia. La licencia MIT cubre solo el código de este proyecto, no la música.

Software de terceros, cada uno con su propia licencia (se descarga al instalar y no está incluido en este repositorio):

- [Demucs](https://github.com/facebookresearch/demucs): licencia MIT (incluye el modelo preentrenado htdemucs)
- [PyTorch](https://pytorch.org/): licencia tipo BSD
- [NumPy](https://numpy.org/) y [soundfile](https://github.com/bastibe/python-soundfile): licencia BSD
- [FFmpeg](https://ffmpeg.org/): LGPL / GPL (lo instala el usuario)
