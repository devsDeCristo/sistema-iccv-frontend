import { useNavigate } from 'react-router-dom';
import {
  DevicesOutlined,
  GppMaybeOutlined,
  History,
  Login,
} from '@mui/icons-material';
import { NavTabs } from '../../../../components/navTabs';
import { useRole } from '../../../../hooks/useRole';

export type AbaDoAcesso = 'sessoes' | 'alertas' | 'logins' | 'atividades';

/**
 * As quatro abas do controle de acesso: quem está usando agora, o que pede
 * atenção, quem tentou entrar e o que cada um mudou. Cada aba é uma rota
 * (`/admin/acesso/<aba>`). O super admin só tem Atividades, e uma régua de
 * uma aba só não diz nada: para ele a régua não aparece.
 */
function AbasDoControle({
  aba,
  alertas,
}: {
  aba: AbaDoAcesso;
  alertas?: number;
}) {
  const navigate = useNavigate();
  const { isDev } = useRole();

  if (!isDev) return null;

  return (
    <NavTabs
      value={aba}
      onChange={(nova) => navigate(`/admin/acesso/${nova}`)}
      options={[
        { value: 'sessoes', label: 'Sessões', icon: <DevicesOutlined /> },
        {
          value: 'alertas',
          label: 'Alertas',
          icon: <GppMaybeOutlined />,
          contagem: alertas,
        },
        { value: 'logins', label: 'Logins', icon: <Login /> },
        {
          value: 'atividades',
          label: 'Atividades',
          icon: <History />,
        },
      ]}
      sx={{ mb: 2 }}
    />
  );
}

export { AbasDoControle };
