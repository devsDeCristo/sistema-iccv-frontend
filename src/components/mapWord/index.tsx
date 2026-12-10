import { Box } from '@mui/material';

const getEmbedUrl = (url?: string | null): string | null => {
  if (!url) return null;

  // Já é um link de embed — e só do Google, em https. Antes bastava o texto
  // conter "google.com/maps/embed": `javascript:...//google.com/maps/embed`
  // ou outro site com isso na query iam direto para o `src` do iframe
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (
      protocol === 'https:' &&
      /^(www\.|maps\.)?google\.com(\.[a-z]{2})?$/.test(hostname) &&
      pathname.startsWith('/maps/embed')
    ) {
      return url;
    }
  } catch {
    // não é URL: é endereço, vai como busca abaixo
  }

  try {
    const encodedUrl = encodeURIComponent(url);
    return `https://www.google.com/maps?q=${encodedUrl}&output=embed`;
  } catch {
    return null;
  }
};
interface GoogleMapProps {
  linkMap: string;
  height?: number | string;
  width?: number | string;
}
const GoogleMap = ({ linkMap, height = 300, width = 400 }: GoogleMapProps) => {
  const embedUrl = getEmbedUrl(linkMap);
  return (
    <Box
      className="mapouter"
      sx={(theme) => ({
        position: 'relative',
        textAlign: 'right',
        width: '100%',
        height: 'fit-content',
        // no escuro o mapa claro estoura na página: inverte e gira o matiz
        // para a água continuar azul e o verde continuar verde
        ...(theme.palette.mode === 'dark' && {
          '& iframe': { filter: 'invert(90%) hue-rotate(180deg)' },
        }),
      })}
    >
      {!embedUrl ? (
        <div
          style={{
            height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px dashed #ccc',
            borderRadius: 8,
          }}
        >
          Informe um link válido do Google Maps
        </div>
      ) : (
        <>
          <iframe
            title="Google Maps Preview"
            src={embedUrl}
            width={width}
            height={height}
            style={{ border: 0, borderRadius: 8 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <a
            href="https://norsumediagroup.com/embed-google-map-website-free"
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'none' }}
          >
            Embed Map on Website for Free
          </a>
        </>
      )}
    </Box>
  );
};

export default GoogleMap;
