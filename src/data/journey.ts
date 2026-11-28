// Capítulos de la home que siguen al recorrido de 7 escenas (ver data/landing.ts).
// El id es el ancla de la sección; los del nav (#como-funciona, #que-es, #soluciones, #casos, #contacto) no cambian.
export const CAPITULOS = [
  { n: 2, id: 'como-funciona', label: 'Cómo trabajo' },
  { n: 3, id: 'que-es', label: 'Quién soy' },
  { n: 4, id: 'soluciones', label: 'Servicios' },
  { n: 5, id: 'casos', label: 'Arquitecturas' },
  { n: 6, id: 'biblioteca', label: 'Biblioteca' },
  { n: 7, id: 'para-quien', label: '¿Para quién?' },
  { n: 8, id: 'contacto', label: 'Contacto' },
] as const;
