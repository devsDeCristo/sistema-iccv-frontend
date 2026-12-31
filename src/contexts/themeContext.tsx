import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useMemo,
} from 'react';
import { useMediaQuery } from '@mui/material';
import { myTheme } from '../themes';

interface ThemeContextType {
  colorMode: boolean;
  toggleColorMode: () => void;
  theme: ReturnType<typeof myTheme>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const CustomThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
}) => {
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: light)');
  // lido já na primeira pintura: num efeito, a página nascia no outro tema e era
  // desenhada duas vezes
  const [escolhido, setEscolhido] = useState(() =>
    localStorage.getItem('theme')
  );
  const colorMode = escolhido ? escolhido === 'dark' : prefersDarkMode;

  /**
   * `color-scheme` do elemento raiz seguindo o tema do app.
   *
   * Quem pinta a barra de rolagem, e os controles nativos, é o navegador — e
   * ele obedece ao `color-scheme`, que no `index.css` está como `light dark`,
   * ou seja, segue o sistema operacional. Como o tema aqui é um interruptor
   * nosso, quem estivesse com o SO no escuro via barra escura mesmo no tema
   * claro.
   *
   * Vai em estilo inline no elemento: assim vence a regra do `:root` sem
   * depender da ordem em que as folhas de estilo entram na página.
   */
  useEffect(() => {
    document.documentElement.style.colorScheme = colorMode ? 'dark' : 'light';
  }, [colorMode]);

  const toggleColorMode = () => {
    const novo = colorMode ? 'light' : 'dark';
    setEscolhido(novo);
    localStorage.setItem('theme', novo);
  };

  const theme = useMemo(() => myTheme(colorMode), [colorMode]);

  const value = {
    colorMode,
    toggleColorMode,
    theme,
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useThemeContext = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error(
      'useThemeContext must be used within a CustomThemeProvider'
    );
  }
  return context;
};
