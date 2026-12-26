# Repásalo · Motor de aprendizaje

Una app con dos rutas para practicar PAA y EXANI-II. Conserva la interfaz móvil del primer prototipo. El [documento técnico](ARQUITECTURA.md) explica el código, los datos y las pruebas.

## Abrir la app

Desde la raíz del repositorio, con Node.js 22 o posterior, sin instalar paquetes:

```sh
cd mainengine
npm test
npm start
```

Abre [Repásalo local](http://127.0.0.1:4178/). Usa el servidor para cargar los módulos del navegador. Las soluciones preparadas funcionan sin conexión a internet. Para detener el proceso usa Ctrl+C.

## Comparar A y B en dos minutos

1. Selecciona PAA, Estadística y **A · Guiada**. Mantén pulsado el botón de inicio durante 0.65 segundos o mantén Enter con el botón enfocado.
2. Avanza del ejemplo a la primera práctica. En una sesión nueva, elige 18 para el promedio de 3, 7 y 8. Revisa el error y continúa. A pasa a Mediana.
3. Regresa al inicio y cambia a **B · Adaptativa**. Repite el mismo error. B te ofrece otro promedio. La respuesta 7 y su equivalente 14/2 son válidas en este segundo ejercicio.
4. Termina una ronda de cinco preguntas por ruta. En **Progreso → Comparar rutas** revisa las últimas rondas. Repetir las preguntas puede favorecer a la segunda ruta.
5. Prueba **Cambiar tema** y el selector de examen. Los intentos, el avance pendiente, los puntos y el repaso quedan separados por examen, tema y ruta en el navegador.

## Tutor de IA

El servidor activa la IA cuando recibe `OPENAI_API_KEY` en su entorno. Para introducirla sin guardarla en el historial de zsh, detén la instancia anterior y ejecuta desde `mainengine/`:

```zsh
read -rs 'OPENAI_API_KEY?Clave de API (oculta): '
echo
OPENAI_API_KEY="$OPENAI_API_KEY" npm start
unset OPENAI_API_KEY
```

La clave pertenece al servidor. Mantenla fuera de archivos del repositorio y del navegador. El modelo predeterminado es `gpt-6.1-terra`. Puedes definir `OPENAI_MODEL` con un modelo compatible con Responses, razonamiento bajo y salida estructurada. `PORT` permite cambiar el puerto.

**Con la clave configurada, cada revisión de práctica puede generar un cargo.** La app pide una explicación y una pregunta de comprobación al revisar. En la ronda cronometrada solo hay tutor al abrirlo después de entregar. Cada duda adicional puede generar otra llamada. Se envían el ejercicio, su solución, la respuesta, la duda y hasta cuatro mensajes recientes. Evita datos personales. Si falta la clave o falla la consulta, se identifica la guía local.

## Alcance

Hay ocho lecciones por examen y tres habilidades por lección. Cada examen ofrece 118 ejercicios de práctica y 8 ejemplos resueltos. Se comparten algunos textos y se usan variantes numéricas. El contenido es original y sigue temas de las guías aportadas. Las referencias indican páginas temáticas. El banco no reproduce los PDF ni cubre todos los módulos específicos del EXANI-II. Las rondas son prácticas cortas sin equivalencia con un puntaje oficial.

## Operación

El servidor escucha en `127.0.0.1`. Para un piloto privado detrás de un proxy HTTPS en la misma máquina, conserva el encabezado Host externo y define `PUBLIC_ORIGIN` con el origen HTTPS exacto sin barra final y `APP_PASSWORD` con un secreto aleatorio de al menos 16 caracteres. El usuario de acceso es `repasalo`. El acceso compartido está pensado para un piloto controlado. Cada proceso admite 24 solicitudes válidas de IA por minuto y 3 simultáneas.

Antes de abrir al público, valida el tutor con la cuenta de producción, revisa el contenido con docentes, configura identidades individuales, cuotas persistentes por usuario, presupuesto del proveedor, privacidad y monitoreo. El avance es local. Usa una sola pestaña por sesión. No hay sincronización entre equipos ni garantías de integridad para exámenes supervisados.
