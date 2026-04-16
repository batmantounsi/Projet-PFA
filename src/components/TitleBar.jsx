import { useTheme } from '../context/ThemeContext'

export default function TitleBar() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  // Vérifie si on est dans Electron (pour ne pas afficher ça sur Vercel !)
  const isElectron = window.electronAPI !== undefined;

  if (!isElectron) return null;

  const handleMinimize = () => window.electronAPI.minimize()
  const handleMaximize = () => window.electronAPI.maximize()
  const handleClose = () => window.electronAPI.close()

  return (
    <div 
      className={`h-8 flex justify-between items-center select-none z-[9999] w-full ${
        isDark ? 'bg-[#0B0E14] text-gray-400' : 'bg-gray-200 text-gray-700'
      }`}
      // C'est ça qui permet de drag & drop la fenêtre :
      style={{ WebkitAppRegion: 'drag' }} 
    >
      {/* Logo & Titre à gauche */}
      <div className="flex items-center gap-2 pl-3">
        <div className="w-4 h-4 rounded bg-[var(--accent)] text-white flex items-center justify-center text-[8px] font-black">U</div>
        <span className="text-[11px] font-bold font-syne tracking-widest uppercase opacity-80 mt-0.5">
          UniPlatform
        </span>
      </div>

      {/* Boutons de contrôle à droite */}
      <div className="flex h-full" style={{ WebkitAppRegion: 'no-drag' }}>
        <button onClick={handleMinimize} className={`px-4 h-full transition-colors flex items-center justify-center ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/10'}`}>
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M20 14H4v-2h16v2z"/></svg>
        </button>
        <button onClick={handleMaximize} className={`px-4 h-full transition-colors flex items-center justify-center ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/10'}`}>
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="1" ry="1"/></svg>
        </button>
        <button onClick={handleClose} className="px-4 h-full hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg>
        </button>
      </div>
    </div>
  )
}