import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useTheme } from '../context/ThemeContext'

export default function UpdatePopup() {
  const [note, setNote] = useState(null)
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  useEffect(() => {
    const fetchLatestUpdate = async () => {
      // Get the single latest published release note
      const { data, error } = await supabase
        .from('release_notes')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!error && data) {
        // Check local storage to see if this specific version was already dismissed
        const hasSeen = localStorage.getItem(`seen_update_${data.version}`)
        if (!hasSeen) {
          setNote(data)
        }
      }
    }

    fetchLatestUpdate()
  }, [])

  if (!note) return null

  const handleDismiss = () => {
    // Save to local storage so they never see THIS version's popup again
    localStorage.setItem(`seen_update_${note.version}`, 'true')
    setNote(null)
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade backdrop-blur-sm">
      <div className={`w-full max-w-lg p-1 rounded-3xl shadow-2xl transform transition-all animate-modal-pop bg-gradient-to-br from-[var(--accent)] to-purple-600`}>
        <div className={`w-full h-full p-6 sm:p-8 rounded-[22px] flex flex-col ${isDark ? 'bg-[#11131A]' : 'bg-white'}`}>
          
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center flex-shrink-0 shadow-inner">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Mise à jour • v{note.version}</span>
              <h3 className="text-2xl font-bold font-syne leading-tight">{note.title}</h3>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[40vh] pr-2 custom-scrollbar mb-6">
            {/* Using whitespace-pre-wrap so line breaks in your text area show up properly */}
            <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              {note.content}
            </p>
          </div>

          <button onClick={handleDismiss} className="w-full py-3.5 rounded-xl font-bold transition-all bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white shadow-lg shadow-[var(--accent-glow)] flex justify-center items-center">
            Génial, merci !
          </button>
        </div>
      </div>
    </div>
  )
}