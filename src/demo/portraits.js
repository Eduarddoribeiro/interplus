/*
 * Retratos desenhados para as fotos da demonstração: nenhuma criança
 * real aparece. Devolve um SVG como data URL.
 */
function portrait({ sky, skin, hair, shirt, style }) {
  const top =
    style === "curly"
      ? `<g fill="${hair}"><circle cx="82" cy="92" r="24"/><circle cx="104" cy="72" r="26"/><circle cx="134" cy="68" r="26"/><circle cx="158" cy="86" r="24"/><circle cx="168" cy="108" r="16"/><circle cx="73" cy="112" r="16"/></g>`
      : `<path fill="${hair}" d="M70 122c-6-48 20-70 52-70s58 20 50 70c-6-16-12-26-20-32-20 8-46 8-64-2-8 8-14 18-18 34z"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">
<rect width="240" height="300" fill="${sky}"/>
<path fill="${shirt}" d="M22 300c2-56 36-76 72-82h52c36 6 70 26 72 82z"/>
<path fill="#fff" d="M90 219l30 32 30-32 10 3-40 44-40-44z"/>
<path fill="${skin}" d="M100 180h40v40c-8 14-32 14-40 0z"/>
<path fill="#000" opacity=".12" d="M100 196c12 10 28 10 40 0v10c-12 10-28 10-40 0z"/>
<circle cx="70" cy="138" r="12" fill="${skin}"/><circle cx="170" cy="138" r="12" fill="${skin}"/>
<path fill="${skin}" d="M72 118c0-32 20-50 48-50s48 18 48 50c0 48-18 82-48 82s-48-34-48-82z"/>
${top}
<g fill="#2A1B14"><circle cx="101" cy="136" r="5.5"/><circle cx="139" cy="136" r="5.5"/></g>
<g fill="none" stroke-linecap="round" stroke-width="4"><path stroke="${hair}" d="M91 121q10-7 19-1M130 120q9-6 19 1"/><path stroke="#000" stroke-opacity=".2" d="M120 142q-5 14 2 15"/></g>
<path fill="#fff" stroke="#8A3B2E" stroke-width="3" stroke-linejoin="round" d="M101 168q19 7 38 0-6 17-19 17t-19-17z"/>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const DEMO_PORTRAITS = [
  portrait({ sky: "#CFE3F1", skin: "#C98B62", hair: "#2B1A12", shirt: "#C8102E", style: "curly" }),
  portrait({ sky: "#F3E3C3", skin: "#EDBE98", hair: "#6A4023", shirt: "#C8102E", style: "short" }),
];
