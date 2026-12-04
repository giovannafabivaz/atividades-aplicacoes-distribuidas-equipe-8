/** Links públicos do Google Maps (Maps URLs): não exigem chave de API. */

function formatarNumero(n: number): string {
  // Sem zeros à direita e sem notação científica (ex.: -19.98, -43.85).
  return n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
}

export function criarLinksMapa(latitude: number, longitude: number): Record<string, string> {
  const coords = encodeURIComponent(`${formatarNumero(latitude)},${formatarNumero(longitude)}`);
  return {
    mapa: `https://www.google.com/maps/search/?api=1&query=${coords}`,
    rota: `https://www.google.com/maps/dir/?api=1&destination=${coords}`,
    street_view: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coords}`,
  };
}
