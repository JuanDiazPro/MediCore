/** Convierte una foto en una miniatura JPEG para guardarla en el expediente de la visita. */
export async function comprimirImagen(file: File, max = 200, calidad = 0.62): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.readAsDataURL(file)
  })

  const imagen = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('La imagen no es válida.'))
    img.src = dataUrl
  })

  const escala = Math.min(1, max / Math.max(imagen.width, imagen.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(imagen.width * escala))
  canvas.height = Math.max(1, Math.round(imagen.height * escala))
  const contexto = canvas.getContext('2d')
  if (!contexto) return dataUrl
  contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height)
  const miniatura = canvas.toDataURL('image/jpeg', calidad)
  if (miniatura.length > 90_000) throw new Error('La foto es demasiado grande; intenta con otra.')
  return miniatura
}
