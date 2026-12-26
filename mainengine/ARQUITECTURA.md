# Cómo funciona el motor de Repásalo

La aplicación comparte una interfaz, un banco y un corrector. La decisión que cambia entre A y B es **qué ejercicio presentar a continuación**. El tutor interviene después de calificar. Así puedes comparar las rutas con las mismas reglas de puntuación.

## 1. Un intento de principio a fin

Supón que una estudiante escribe 18 al calcular el promedio de 3, 7 y 8. La suma es correcta, pero falta dividirla entre tres.

| Momento | Qué hace el código | Qué ve la estudiante |
| --- | --- | --- |
| Comienza la sesión | `start` abre `run` y `appendItem` pide un ID a `nextItem`. | La primera pregunta y una pista opcional. |
| Revisa | `correct` compara su elección con la clave 6. `record` registra el error de Media y programa su repaso. | Un diagnóstico sobre la suma y el cálculo correcto. |
| Recibe ayuda | `autoCoach` pide una explicación si hay IA. El servidor reconstruye el problema desde el ID. | La explicación local aparece de inmediato. La IA puede añadir una pregunta de comprobación. |
| Continúa en A | La posición siguiente corresponde a la segunda habilidad. | Una mediana. La pregunta fallada queda en Mi repaso. |
| Continúa en B | Se prioriza otra pregunta de la habilidad fallada. | Un promedio diferente, marcado como refuerzo. |

Resolver la variante mejora el historial de la habilidad. Para quitar el ejercicio original de Mi repaso hace falta acertar ese ejercicio. Así se separan las señales de avance general y la corrección de un error específico.

## 2. Mapa de archivos

| Archivo | Responsabilidad | Dónde intervenir |
| --- | --- | --- |
| [package.json](package.json) | Declara módulos de JavaScript, versión de Node y comandos. | `npm start` y `npm test`. |
| [public/index.html](public/index.html) | Contiene el marco del teléfono, el área principal y el diálogo. | Estructura común de las pantallas. |
| [public/style.css](public/style.css) | Conserva fuente, colores, tarjetas, navegación, estados táctiles y adaptación móvil del prototipo. | Apariencia, tamaños y movimiento reducido. |
| [public/icons.js](public/icons.js) y [assets](public/assets/) | Iconos, mascota animada y tipografía del prototipo. | Recursos visuales y avisos de licencia de Hanken Grotesk y Lucide. |
| [public/banco.js](public/banco.js) | Construye los catálogos, genera matemáticas, define formatos por examen y asigna identificadores estables. | Lecciones, fórmulas, referencias y distractores. |
| [public/letras.js](public/letras.js) | Contiene los textos, respuestas y justificaciones de Lectura, Redacción e Inglés. | `language` elige la versión de Redacción para cada examen. |
| [public/engine.js](public/engine.js) | Implementa selección, evaluación, progreso y cierre de ronda sin depender del navegador. | Reglas pedagógicas y de puntuación. |
| [public/app.js](public/app.js) | Conecta las pantallas con el motor, el almacenamiento, el reloj y el chat. | Flujo de usuario e interacción. |
| [server.js](server.js) | Sirve archivos de la carpeta pública, valida solicitudes y limita las consultas. | Configuración operativa y acceso. |
| [tutor.js](tutor.js) | Construye el contexto académico y valida la respuesta del proveedor. | Instrucciones, formato y límites del tutor. |
| [engine.test.js](engine.test.js) | Prueba el motor, las claves, el tutor y el servidor con Node. | Regresiones y casos nuevos. |

## 3. Banco y fuentes

`courses[examen]` organiza las lecciones. Cada lección tiene una clave estable, título, objetivo, referencias, tres pistas de estrategia, un ejemplo resuelto y una lista de ejercicios. `bank[id]` permite recuperar cualquier ficha en el navegador o el servidor sin enviar el banco en la solicitud.

El ID `PAA-datos-0-0` identifica examen, lección, posición de la habilidad y variante. La ficha incluye `pregunta`, `tema`, `pista`, `respuesta`, `pasos` y `ref`. `opciones` vale `null` en respuesta abierta. `errores` asocia elecciones concretas a comentarios y `bars` contiene las frecuencias de la gráfica. El ejemplo se separa de la práctica y de las rondas.

| Contenido | Guía de estudio PAA, páginas impresas | Guía EXANI-II UAA 2023, páginas impresas |
| --- | --- | --- |
| Estadística y probabilidad | 35–36, 47–48 y 50 | 20–21 |
| Aritmética, álgebra y geometría | 34–36, 38–41 y 44–46 | 20–22 |
| Lectura | 6–7 y 14–18 | 14–18 |
| Redacción | 26–29, elisión, integración y adición | 19–20, concordancia, ortografía y registro |
| Inglés | 62–65 y 67 | 22–27 |

La media inversa sigue el razonamiento del ejemplo 16 de la página 50 de la PAA. El trabajo con polinomios sigue el análisis de signos y distribución de la página 22 de EXANI-II. Se cambiaron contextos, datos y soluciones. La referencia de cada ficha orienta al tema. Los reactivos son de Repásalo.

Cada examen tiene 5 lecciones matemáticas con 17 ejercicios y 3 de lenguaje con 11. En total son 236 fichas de práctica, con 214 enunciados distintos al contar los datos de las gráficas. Lectura e Inglés comparten algunos enunciados entre exámenes. Las 16 fichas de ejemplo se cuentan aparte. PAA combina preguntas de cuatro opciones y respuesta numérica. EXANI-II utiliza tres opciones.

## 4. Selección y puntuación

- **A · Guiada.** `nextItem` sigue el orden de las tres habilidades. En cada posición elige una variante nueva o la que lleva más tiempo sin aparecer.
- **B · Adaptativa.** La prioridad es reforzar el error inmediatamente anterior, volver a una habilidad con repaso vencido, explorar una nueva y por último consolidar la de menor proporción de aciertos. Una habilidad ocupa como máximo dos de los tres turnos. Los empates favorecen preguntas menos recientes y luego el orden del banco. La adaptación usa reglas explícitas.
- **Ambas.** Se excluyen los ID usados en la práctica actual. En Mi repaso cuentan los errores pendientes por pregunta, ordenados por frecuencia histórica. Las guardadas son una lista independiente.
- **Ronda.** `round` rota una secuencia de cinco ejercicios para cubrir las tres habilidades. El número de ronda determina la serie. `finishRound` califica una sola vez al entregar o vencer los siete minutos. Las omisiones cuentan como errores. Salir no detiene el reloj.
- **Corrección.** `fraction` convierte enteros, decimales con punto o coma y fracciones en pares de enteros grandes. `correct` usa productos cruzados para aceptar equivalencias exactas. En opción múltiple se compara el texto seleccionado.
- **Memoria.** `record` cuenta intentos y aciertos por habilidad. Tras aciertos en días distintos se programan repasos a 1, 3, 7 y 14 días. Un error reinicia la secuencia. Son intervalos de diseño ajustables. En A se muestran como información y en B influyen en la selección.
- **Motivación.** Cada pregunta distinta acertada da 10 XP una vez al día. La meta es tres aciertos y cada nivel requiere 100 XP. El indicador de dominio pide al menos cuatro aciertos de cinco en tres días diferentes. Describe el desempeño en este banco.

## 5. Interfaz y persistencia

`render` construye la pantalla activa. `action` procesa los botones y `go` guarda el estado antes de cambiar de vista. `beginHold` y `cancelHold` manejan el gesto de mantener pulsado. `compare` consulta la otra ruta para mostrar los resultados juntos.

`initial` crea un estado por examen, ruta y lección. `run` guarda la sesión activa, las respuestas, la posición y el vencimiento. `last` guarda la última ronda. `skills` resume el aprendizaje. `seenAt` indica antigüedad, `errors` y `counts` organizan el repaso y `earned` evita premios duplicados.

`localStorage` usa el prefijo `repasalo-main-v1`. La preferencia de examen, ruta, tema, universidad, objetivo y vibración se guarda aparte del avance. El historial del chat vive en memoria. Eliminar los datos del sitio borra el progreso. El servidor no recibe esas preferencias.

## 6. Tutor y calidad

1. `GET /mode` comunica si hay clave configurada. Para validar la conexión hace falta una consulta real.
2. Al revisar una práctica, `autoCoach` inicia una única petición. Abrir el tutor reutiliza esa petición. `ask` gestiona las dudas posteriores. En ronda se espera hasta la entrega.
3. `POST /tutor` recibe ID, respuesta, duda y hasta cuatro mensajes. `context` valida longitud, roles y opciones. Reconstruye en el servidor la clave, el diagnóstico, las frecuencias y la solución.
4. `teach` llama a la [API Responses con salida estructurada](https://developers.openai.com/api/docs/guides/structured-outputs/) y `store: false`. Pide una clave, una explicación breve y una pregunta de comprobación. El modelo [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) se puede cambiar por configuración.
5. Si hay rechazo, demora, JSON inválido, clave distinta o texto fuera de límites, la interfaz conserva la solución preparada. El texto se muestra escapado. La IA no escribe en el progreso ni decide cuál es la respuesta válida.

La coincidencia de la clave no garantiza que toda la prosa sea correcta. Antes de abrir el acceso conviene evaluar muestras de las dos guías con docentes. Revisar especialmente fracciones equivalentes, errores de signo, lectura de gráficas, justificación textual y dudas ambiguas. Por cada caso, comprobar exactitud, utilidad para el siguiente intento y ausencia de datos inventados.

## 7. Pruebas y ampliación

`npm test` corre las pruebas sin consumir API. Comprueba el banco, recalcula soluciones matemáticas, simula ambas rutas y prueba una ronda vencida. Un proveedor simulado permite comprobar el formato de la solicitud, errores de respuesta y límites HTTP. El servidor de prueba utiliza un puerto local temporal.

Para añadir ejercicios, agrega variantes al final de una habilidad, conserva los ID ya usados y separa el ejemplo resuelto. Si necesitas cambiar el orden o sustituir una ficha por otra incompatible, migra los identificadores guardados o cambia la versión de almacenamiento. Actualiza las pruebas de cantidades y de claves. Mantén al menos tres variantes de práctica por habilidad para que los dos recorridos permitan repeticiones espaciadas.
