import { useState, cloneElement } from 'react'
import { useTheme } from '../context/ThemeContext'
import { BADGES } from '../constants/Badges'

export default function LevelBadge({ xp = 0, isOwnProfile = false, selectedBadgeId = null }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  const [isLevelModalOpen, setIsLevelModalOpen] = useState(false)

  // Level Math
  const currentLevel = Math.floor(xp / 100)
  const xpIntoCurrentLevel = xp % 100
  const progressPercent = xpIntoCurrentLevel

  // Find the selected badge object if the user has one equipped
  const activeBadge = BADGES.find(b => b.id === selectedBadgeId)

  return (
    <>
      {/* THE COMPACT LUXURY LEVEL WIDGET & BADGE SHOWCASE */}
      <div 
        onClick={() => setIsLevelModalOpen(true)}
        className={`p-5 rounded-[2rem] cursor-pointer transition-all duration-300 hover:-translate-y-1 flex flex-col gap-5 ${
          isDark 
            ? 'bg-gradient-to-b from-[#14161F] to-[#0a0c11] shadow-[0_15px_40px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_50px_rgba(var(--accent-rgb),0.15)]' 
            : 'bg-gradient-to-b from-white to-gray-50 shadow-[0_15px_35px_rgba(0,0,0,0.05)] hover:shadow-[0_20px_45px_rgba(var(--accent-rgb),0.1)]'
        }`}
        title="View progression"
      >
        {/* Top: Minimalist Level Header (No Border) */}
        <div className="flex justify-between items-center px-1">
          <div>
            <h3 className="font-bold font-syne text-[10px] tracking-[0.15em] uppercase opacity-40 mb-1">Status</h3>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black font-syne uppercase">Level</span>
            </div>
          </div>
          <div className="relative">
             {/* Ambient Pulse Glow for Level */}
             <div className="absolute inset-0 rounded-full bg-[var(--accent)] opacity-20 blur-md animate-pulse"></div>
             <div className="relative w-11 h-11 rounded-full border-2 border-[var(--accent)] flex items-center justify-center font-black text-lg text-[var(--accent)] bg-[var(--accent-dim)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.4)]">
               {currentLevel}
             </div>
          </div>
        </div>

        {/* Bottom: Refined Badge Showcase (No Border) */}
        {(activeBadge || isOwnProfile) && (
          <div className={`relative p-5 rounded-2xl flex flex-col items-center justify-center gap-3 transition-colors ${
            activeBadge 
              ? (isDark ? 'bg-black/20' : 'bg-gray-100/50')
              : (isDark ? 'bg-[#07090F]/30 border-2 border-dashed border-gray-700/60 hover:border-gray-600' : 'bg-gray-100/30 border-2 border-dashed border-gray-200 hover:border-gray-300')
          }`}>
            
            {activeBadge ? (
              // EQUIPPED BADGE: Compact Luxury Display
              <div className={`relative z-10 flex flex-col items-center justify-center ${activeBadge.colorClass} group`}>
                
                {/* Refined Background Ambient Glow (Aura) */}
                <div className="absolute -top-1 w-16 h-16 bg-current opacity-20 blur-xl rounded-full transition-all group-hover:opacity-40 duration-500"></div>
                
                {/* Sleek Floating Icon */}
                <div className="relative z-10 drop-shadow-[0_0_10px_currentColor] transition-transform duration-500 group-hover:-translate-y-1.5">
                  {/* Smaller Icon for compact feel */}
                  {cloneElement(activeBadge.icon, { className: "w-7 h-7" })}
                </div>

                {/* Pedestal Light Line (Subtle) */}
                <div className="w-10 h-0.5 mt-2 rounded-[100%] bg-gradient-to-r from-transparent via-current to-transparent opacity-30 transition-all duration-500 group-hover:w-6 group-hover:opacity-10"></div>

                {/* Clean Typography */}
                <div className="text-center mt-3">
                  <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 dark:text-gray-400 opacity-60">Featured</span>
                  <p className="text-xs font-black uppercase tracking-wider font-syne drop-shadow-sm mt-0.5">
                    {activeBadge.name}
                  </p>
                </div>

              </div>
            ) : (
              // EMPTY STATE: Minimalist Slot
              <div className="relative w-full flex flex-col items-center py-1 opacity-50 hover:opacity-100 transition-opacity">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-gray-800/40' : 'bg-gray-200/50'} shadow-inner`}>
                  <svg className="w-5 h-5 opacity-30" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                  </svg>
                </div>
                <div className="mt-3 text-center">
                  <span className="text-[9px] font-bold uppercase tracking-[0.15em] opacity-50 block">Featured</span>
                  <span className="text-xs font-bold opacity-30 mt-0.5 block">Empty Slot</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* THE LEVEL PROGRESS MODAL (Unchanged) */}
      {isLevelModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setIsLevelModalOpen(false)}>
          <div className={`w-full max-w-sm rounded-3xl p-6 sm:p-8 shadow-2xl relative ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
            
            <button onClick={() => setIsLevelModalOpen(false)} className={`absolute top-4 right-4 p-2 rounded-full transition-transform hover:scale-105 ${isDark ? 'bg-gray-800 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <div className="text-center mb-6 mt-2">
              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-[var(--accent)] to-purple-600 rounded-full flex items-center justify-center text-4xl font-black text-white shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)] mb-4">
                {currentLevel}
              </div>
              <h3 className="text-2xl font-bold font-syne">Niveau {currentLevel}</h3>
              <p className="text-sm opacity-60 mt-1">{xp} XP au total</p>
            </div>

            <div className="mb-8 p-4 rounded-2xl border dark:border-gray-800 dark:bg-[#07090F] bg-gray-50 border-gray-100">
              <div className="flex justify-between text-sm font-bold mb-3">
                <span>Progression</span>
                <span className="text-[var(--accent)]">{xpIntoCurrentLevel} / 100 XP</span>
              </div>
              <div className="w-full h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden shadow-inner">
                <div 
                  className="h-full bg-gradient-to-r from-[var(--accent)] to-purple-500 rounded-full transition-all duration-1000 ease-out" 
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <p className="text-center text-xs opacity-50 mt-3 font-medium">
                Plus que {100 - xpIntoCurrentLevel} XP pour le Niveau {currentLevel + 1} !
              </p>
            </div>

            {/* Dynamic Badges Grid */}
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider opacity-60 mb-3 ml-1">Badges & Récompenses</h4>
              <div className="grid grid-cols-3 gap-3">
                {BADGES.map((badge) => {
                  const isUnlocked = currentLevel >= badge.reqLevel;
                  
                  return (
                    <div 
                      key={badge.id} 
                      className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all ${
                        isUnlocked 
                          ? `${badge.bgClass} ${badge.borderClass} ${badge.colorClass}`
                          : isDark ? 'bg-gray-800/30 border-gray-700/50 text-gray-500' : 'bg-gray-100 border-gray-200 text-gray-400'
                      }`}
                      title={badge.description}
                    >
                      {isUnlocked ? (
                        <>
                          <div className="mb-2 drop-shadow-md">{badge.icon}</div>
                          <span className="text-[9px] font-bold uppercase tracking-wider">{badge.name}</span>
                        </>
                      ) : (
                        <>
                          <div className="mb-2 opacity-30">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider opacity-50">Lvl {badge.reqLevel}</span>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  )
}