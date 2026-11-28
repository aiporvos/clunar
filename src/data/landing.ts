// Recorrido de la home: un plano secuencia de 7 escenas (guion en GUION.md, fuera del repo).
// Cada escena tiene su póster (primer fotograma del clip que sale de ella) y un clip que va
// hasta la escena siguiente. La última escena no tiene clip: es el último fotograma del clip 6.

export interface Escena {
  id: string;
  /** Etiqueta corta para el riel lateral. */
  lugar: string;
  poster: string;
  posterMobile: string;
  clip?: string;
  clipMobile?: string;
  /** Punto horizontal (%) que se mantiene a la vista cuando la pantalla recorta el video. */
  focus: number;
}

const base = '/video/landing';
const escena = (i: number, id: string, lugar: string, focus = 50, conClip = true): Escena => ({
  id,
  lugar,
  poster: `${base}/scene${i}.webp`,
  posterMobile: `${base}/scene${i}-720.webp`,
  clip: conClip ? `${base}/clip${i}-1080.mp4` : undefined,
  clipMobile: conClip ? `${base}/clip${i}-720.mp4` : undefined,
  focus,
});

export const ESCENAS: Escena[] = [
  escena(0, 'inicio', 'La hoja'),
  escena(1, 'el-caos', 'El caos'),
  escena(2, 'el-orden', 'El orden'),
  escena(3, 'company-brain', 'Company brain'),
  escena(4, 'los-agentes', 'Los agentes'),
  escena(5, 'las-reglas', 'Las reglas'),
  escena(6, 'el-proximo-paso', 'El próximo paso', 50, false),
];

export const CTA = {
  diagnostico: '#contacto',
  whatsapp: 'https://wa.me/542604844952',
};
