import { language } from './letras.js'

// Cada habilidad produce [pregunta, respuesta, pasos, distractores, diagnósticos, gráfica].
const math = [
  [
    'datos',
    'Estadística',
    '35–36 y 50',
    '20–21',
    'Distingue el promedio, el centro y el valor más frecuente.',
    [
      [
        'Media',
        'Divide la suma entre la cantidad de datos. Si conoces la media, multiplica por la cantidad para recuperar la suma.',
        (n) => {
          if (n % 6 === 0 || n % 6 === 4) {
            const initial = 70 + n,
              target = initial + 2,
              needed = target * 5 - initial * 4
            return [
              `Nora promedia ${initial} puntos en cuatro pruebas. ¿Cuántos necesita en la quinta para promediar ${target} en total?`,
              needed,
              [
                `Su suma actual es 4 × ${initial} = ${initial * 4}. Necesita acumular 5 × ${target} = ${target * 5}.`,
                `La diferencia es ${target * 5} − ${initial * 4} = ${needed} puntos.`,
              ],
              [target, initial + 8, initial],
              { [target]: 'Ese promedio es la meta del conjunto de cinco pruebas.' },
            ]
          }
          const a = n + 2,
            b = a + 4,
            c = a + 5,
            total = a + b + c
          return [
            `En tres días, Eva leyó ${a}, ${b} y ${c} páginas. ¿Cuántas leyó en promedio por día?`,
            total / 3,
            [
              `El total es ${a} + ${b} + ${c} = ${total} páginas.`,
              `Reparte el total entre los 3 días. ${total} ÷ 3 = ${total / 3} páginas por día.`,
            ],
            [total, b, c],
            {
              [total]: 'Esa es la suma de los tres días.',
              [b]: 'Ese es el valor central de la lista ordenada.',
              [c]: 'Ese es el máximo.',
            },
          ]
        },
      ],
      [
        'Mediana',
        'Ordena la lista. Con dos lugares centrales, promedia ambos valores.',
        (n) => {
          const a = n + 1
          if (n % 3 === 0)
            return [
              `Los tiempos en minutos fueron ${a + 4}, ${a + 10}, ${a + 1}, ${a + 3} y ${a}. ¿Cuál es la mediana?`,
              a + 3,
              [
                `Ordena los cinco tiempos. Quedan ${a}, ${a + 1}, ${a + 3}, ${a + 4}, ${a + 10}.`,
                `Hay dos tiempos a cada lado de ${a + 3}, la mediana.`,
              ],
              [a + 1, a + 4, a + 10],
              { [a + 1]: 'Es el centro de la lista antes de ordenarla.' },
            ]
          return [
            `¿Cuál es la mediana de ${a + 4}, ${a}, ${a + 10} y ${a + 2}?`,
            a + 3,
            [
              `En orden quedan ${a}, ${a + 2}, ${a + 4}, ${a + 10}.`,
              `Los dos valores centrales dan (${a + 2} + ${a + 4}) ÷ 2 = ${a + 3}.`,
            ],
            [a + 2, a + 4, a + 10],
            { [a + 2]: 'Solo tomaste el centro inferior.', [a + 4]: 'Falta el otro valor central.' },
          ]
        },
      ],
      [
        'Moda',
        'Ubica la barra más alta y lee la etiqueta de su base.',
        (n) => {
          const m = (n % 4) + 1
          const bars = [2, 3, 4, 2].map((v, i) => (i + 1 === m ? n + 6 : v))
          return [
            'La gráfica agrupa a los alumnos según los libros que leyeron. ¿Cuál es la moda en libros?',
            m,
            [
              `La barra más alta representa a ${n + 6} alumnos.`,
              `Su base indica ${m}. Esa cantidad de libros es la que más se repite.`,
            ],
            [n + 6, (m % 4) + 1, ((m + 1) % 4) + 1],
            { [n + 6]: 'Ese número cuenta alumnos, no libros.' },
            bars,
          ]
        },
      ],
    ],
  ],
  [
    'numeros',
    'Aritmética',
    '34–35',
    '20–21',
    'Resuelve cambios de precio, proporciones y fracciones.',
    [
      [
        'Porcentaje',
        'Calcula la parte descontada antes de buscar el precio final.',
        (n) => {
          const price = 100 + 20 * n,
            rate = n % 2 ? 15 : 25,
            off = (price * rate) / 100
          return [
            `Una mochila de $${price} tiene ${rate} % de descuento. ¿Cuántos pesos pagas?`,
            price - off,
            [
              `El descuento es ${price} × ${rate}/100 = ${off} pesos.`,
              `Resta el descuento al precio original. ${price} − ${off} = ${price - off} pesos.`,
            ],
            [off, price + off, price - rate],
            { [off]: 'Ese es el ahorro.', [price + off]: 'El descuento reduce el precio.' },
          ]
        },
      ],
      [
        'Proporción',
        'Encuentra el costo de una unidad y multiplica.',
        (n) => {
          const price = 7 + n
          return [
            `Tres cuadernos iguales cuestan $${3 * price}. Al mismo precio unitario, ¿cuántos pesos cuestan cinco?`,
            5 * price,
            [
              `Cada uno cuesta ${price * 3} ÷ 3 = ${price} pesos.`,
              `Cinco cuestan 5 × ${price} = ${5 * price} pesos.`,
            ],
            [price, price * 3 + 2, price * 15],
            { [price]: 'Ese es el costo unitario.' },
          ]
        },
      ],
      [
        'Fracciones',
        'Convierte los dos sumandos a partes del mismo tamaño.',
        (n) => {
          const d = n + 3
          return [
            `¿Cuánto vale 1/${d} + 1/${2 * d}?`,
            `3/${2 * d}`,
            [
              `Multiplica por 2 arriba y abajo. 1/${d} equivale a 2/${2 * d}.`,
              `Ahora suma los numeradores. El resultado es 3/${2 * d}.`,
            ],
            [`2/${3 * d}`, `2/${2 * d}`, `3/${d}`],
            { [`2/${3 * d}`]: 'Los denominadores indican tamaños de partes y no se suman.' },
          ]
        },
      ],
    ],
  ],
  [
    'algebra',
    'Álgebra',
    '35 y 38–41',
    '20–22',
    'Distribuye, simplifica y comprueba el valor de una incógnita.',
    [
      [
        'Distributiva',
        'Multiplica cada término del paréntesis por el factor exterior.',
        (n) => {
          const k = n + 2
          return [
            `Simplifica ${k}(x + 3) − x.`,
            `${k - 1}x + ${3 * k}`,
            [
              `Distribuye para obtener ${k}x + ${3 * k} − x.`,
              `Resta los coeficientes de x. Queda ${k - 1}x + ${3 * k}.`,
            ],
            [`${k - 1}x + 3`, `${k + 1}x + ${3 * k}`, `${k}x + ${3 * k}`],
            { [`${k - 1}x + 3`]: 'El factor también multiplica al 3.' },
          ]
        },
      ],
      [
        'Polinomios',
        'Al restar un paréntesis cambia el signo de cada término.',
        (n) => {
          const a = n + 4
          return [
            `Si A = x − 3 y B = ${a}x² + ${a}x, simplifica B − 2A.`,
            `${a}x² + ${a - 2}x + 6`,
            [
              `Distribuye −2 en A. Se obtiene −2x + 6.`,
              `Agrupa las x de grado uno. El resultado es ${a}x² + ${a - 2}x + 6.`,
            ],
            [`${a}x² + ${a - 2}x − 6`, `${a}x² + ${a - 1}x + 6`, `${a}x² + ${a + 2}x + 6`],
            { [`${a}x² + ${a - 2}x − 6`]: 'El producto de −2 y −3 es positivo.' },
          ]
        },
      ],
      [
        'Ecuaciones',
        'Deshaz primero la suma y después la multiplicación.',
        (n) => {
          const x = n + 3,
            total = x * 3 + 4
          return [
            `Si 3x + 4 = ${total}, ¿cuánto vale x?`,
            x,
            [
              `Resta 4 a los dos lados. Queda 3x = ${x * 3}.`,
              `Divide entre 3. Con x = ${x} se cumple 3 × ${x} + 4 = ${total}.`,
            ],
            [x * 3, x + 4, total],
            { [x * 3]: 'Ese es el valor de 3x.' },
          ]
        },
      ],
    ],
  ],
  [
    'geometria',
    'Geometría',
    '35–36 y 44–46',
    '20–21',
    'Relaciona longitudes, superficies y distancias.',
    [
      [
        'Perímetro',
        'Suma las longitudes de todos los lados del contorno.',
        (n) => {
          const a = n + 5,
            b = n + 3
          return [
            `Una cancha rectangular mide ${a} m por ${b} m. ¿Cuántos metros mide una vuelta completa?`,
            2 * (a + b),
            [
              `Hay dos lados de ${a} m y dos de ${b} m.`,
              `El contorno mide 2 × (${a} + ${b}) = ${2 * (a + b)} m.`,
            ],
            [a + b, a * b, 2 * a],
            { [a * b]: 'Ese producto mide superficie en metros cuadrados.' },
          ]
        },
      ],
      [
        'Área',
        'Dos triángulos iguales completan un paralelogramo de igual base y altura.',
        (n) => {
          const a = 2 * n + 6,
            b = n + 4
          return [
            `Un triángulo tiene base de ${a} cm y altura perpendicular de ${b} cm. ¿Cuál es su área en cm²?`,
            (a * b) / 2,
            [
              `Multiplica base por altura. ${a} × ${b} = ${a * b}.`,
              `El triángulo ocupa la mitad. ${a * b} ÷ 2 = ${(a * b) / 2} cm².`,
            ],
            [a * b, a + b, (a * b) / 2 + 1],
            { [a * b]: 'Ese resultado corresponde al paralelogramo completo.' },
          ]
        },
      ],
      [
        'Pitágoras',
        'En un triángulo rectángulo, el cuadrado de la hipotenusa es la suma de los cuadrados de los catetos.',
        (n) => {
          const a = 3 * n,
            b = 4 * n,
            c = 5 * n
          return [
            `Una rampa sube ${a} m y avanza ${b} m en horizontal. ¿Cuánto mide en metros el tramo recto inclinado?`,
            c,
            [
              `La rampa es la hipotenusa. Su cuadrado vale ${a}² + ${b}² = ${c * c}.`,
              `La raíz positiva de ${c * c} es ${c}. La rampa mide ${c} m.`,
            ],
            [a + b, c * c, b],
            { [a + b]: 'Esa es la longitud de caminar por ambos catetos.' },
          ]
        },
      ],
    ],
  ],
  [
    'azar',
    'Probabilidad',
    '36 y 47–48',
    '20–21',
    'Cuenta posibilidades y distingue eventos simples de eventos conjuntos.',
    [
      [
        'Evento simple',
        'Divide los casos favorables entre todos los casos equiprobables.',
        (n) => {
          const a = n + 1,
            b = a + 3
          return [
            `Una bolsa contiene ${a} fichas verdes y ${b} grises iguales al tacto. Sacas una al azar. ¿Qué probabilidad hay de que sea verde?`,
            `${a}/${a + b}`,
            [
              `El total es ${a} + ${b} = ${a + b} fichas.`,
              `Hay ${a} verdes, así que la probabilidad es ${a}/${a + b}.`,
            ],
            [`${b}/${a + b}`, `${a}/${b}`, `1/${a + b}`],
          ]
        },
      ],
      [
        'Conteo',
        'Cuenta cuántas elecciones de la segunda categoría admite cada elección de la primera.',
        (n) => {
          const a = n + 3
          return [
            `En una cafetería hay ${a} frutas y 3 cereales. ¿Cuántas parejas de una fruta y un cereal se pueden formar?`,
            3 * a,
            [
              `Para cada fruta hay 3 cereales posibles.`,
              `Son ${a} grupos de 3, en total ${a * 3} parejas.`,
            ],
            [a + 3, a, 3],
            { [a + 3]: 'Sumar cuenta los ingredientes disponibles por separado.' },
          ]
        },
      ],
      [
        'Independencia',
        'Para que ocurran ambos eventos independientes, multiplica sus probabilidades.',
        (n) => {
          const a = n + 3
          return [
            `Giras una ruleta de ${a} sectores iguales numerados del 1 al ${a} y lanzas una moneda justa de forma independiente. ¿Qué probabilidad hay de obtener 1 y cara?`,
            `1/${2 * a}`,
            [
              `El número 1 tiene probabilidad 1/${a}. Cara tiene probabilidad 1/2.`,
              `Al ser independientes, multiplica 1/${a} × 1/2 = 1/${2 * a}.`,
            ],
            [`1/${a}`, `1/${a + 2}`, '1/2'],
          ]
        },
      ],
    ],
  ],
]

export const exams = ['PAA', 'EXANI-II']
export const bank = {}
export const courses = {}
for (const exam of exams) {
  const paa = exam === 'PAA'
  courses[exam] = [...math, ...language(paa)].map(([key, title, p, e, goal, skills], unit) => {
    const ref = paa ? 'Guía PAA · pp. ' + p : 'EXANI-II UAA 2023 · pp. ' + e
    const items = []
    const tips = skills.map(([tema, pista, generate], slot) => {
      const size = typeof generate === 'function' ? 6 : generate.length
      for (let i = 0; i < size; i++) {
        const [pregunta, answer, pasos, wrong, errores = {}, bars] =
          typeof generate === 'function' ? generate(i + (paa ? 1 : 7)) : generate[i]
        const respuesta = String(answer)
        const id = [exam, key, slot, i].join('-')
        const numeric = /^\d+(\/\d+)?$/.test(respuesta)
        let opciones = null
        if (!paa || !numeric || i % 2 === 0) {
          opciones = wrong.slice(0, paa ? 3 : 2).map(String)
          const position =
            (unit * 7 + slot * 5 + i * 5 + Math.floor(i / 3) + Number(!paa)) % (opciones.length + 1)
          opciones.splice(position, 0, respuesta)
        }
        const item = { id, tema, slot, pregunta, respuesta, pasos, pista, opciones, errores, bars, ref }
        bank[id] = item
        items.push(item)
      }
      return { tema, pista }
    })
    const example = items.splice(
      items.findLastIndex((x) => x.slot === 0),
      1,
    )[0]
    return {
      key,
      title,
      goal,
      ref,
      tips,
      example,
      items,
      area: unit < math.length ? 'Matemáticas' : 'Lenguaje',
    }
  })
}
