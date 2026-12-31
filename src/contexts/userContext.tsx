import { createContext, useContext, useState, ReactNode } from 'react';
import { User } from '../types/user';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { clearSession } from '../auth/session';
import { apiClient } from '../config/lib/axios/api-client';

// Tipagem dos dados do usuário

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

// Cria o contexto com valor padrão
const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  // o loader da rota já trouxe a pessoa: começar vazio montava a tela duas vezes
  const [user, setUser] = useState(useLoaderData() as User | null);
  const navigate = useNavigate();
  const logout = () => {
    // encerra a sessão no servidor: sem isto o token seguiria valendo até
    // vencer. O token vai à mão porque o `clearSession` abaixo roda antes do
    // interceptor ler o localStorage; se falhar, a saída local segue igual
    const token = localStorage.getItem('access_token');
    if (token) {
      apiClient
        .post('/auth/logout', null, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .catch(() => undefined);
    }
    setUser(null);
    // só as chaves da sessão: o `clear()` daqui também apagava o tema escolhido
    clearSession();
    navigate('/login');
  };

  return (
    <UserContext.Provider value={{ user, setUser, logout }}>
      {children}
    </UserContext.Provider>
  );
}

// Hook personalizado para acessar o contexto
export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser deve ser usado dentro de um UserProvider');
  }
  return context;
}
