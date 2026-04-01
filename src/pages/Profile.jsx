import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, useParams } from 'react-router-dom' 
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'
import Cropper from 'react-easy-crop'

// --- Time formatting helper ---
const timeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.round((new Date() - date) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 60) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (hours < 24) return `Il y a ${hours}h`;
  if (days === 1) return "Hier";
  return date.toLocaleDateString('fr-FR');
}

// --- Canvas Image Extraction Helper ---
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous') 
    image.src = url
  })

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) return null

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  )

  return new Promise((resolve) => {
    canvas.toBlob((file) => resolve(file), 'image/jpeg')
  })
}

function readFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(reader.result), false)
    reader.readAsDataURL(file)
  })
}

export default function Profile() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  
  // FIXED: Read raw username from URL and strip the '@' if it exists
  const { username: rawUsername } = useParams() 
  const urlUsername = rawUsername?.startsWith('@') ? rawUsername.slice(1) : rawUsername;

  // Profile Ownership States
  const [isOwnProfile, setIsOwnProfile] = useState(true)
  const [userNotFound, setUserNotFound] = useState(false)

  // DB Profile State
  const [dbProfile, setDbProfile] = useState(null)
  const [postCount, setPostCount] = useState(0)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [coverUrl, setCoverUrl] = useState(null)
  
  // Unified Modal & Cropper States
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [uploadTarget, setUploadTarget] = useState('avatar')
  const [isUploading, setIsUploading] = useState(false)
  const [imageSrc, setImageSrc] = useState(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [isCropping, setIsCropping] = useState(false)
  
  // Edit States
  const [isEditingName, setIsEditingName] = useState(false)
  const [editNameValue, setEditNameValue] = useState('')
  const [isUpdatingName, setIsUpdatingName] = useState(false)

  const [isEditingUsername, setIsEditingUsername] = useState(false)
  const [editUsernameValue, setEditUsernameValue] = useState('')
  const [isUpdatingUsername, setIsUpdatingUsername] = useState(false)
  const [usernameError, setUsernameError] = useState('')

  // Activity Feed States
  const [activeTab, setActiveTab] = useState('posts')
  const [userPosts, setUserPosts] = useState([])
  const [userComments, setUserComments] = useState([])
  const [loadingActivity, setLoadingActivity] = useState(true)

  const isDark = theme === 'dark'

  useEffect(() => {
    if (!user) return;

    const fetchProfileData = async () => {
      setLoadingActivity(true);
      setUserNotFound(false);

      let targetUserId = user.id;

      // 1. Resolve whose profile we are looking at using the stripped urlUsername
      if (urlUsername) {
        const { data: targetProfile, error } = await supabase
          .from('profiles')
          .select('id, avatar_url, cover_url, full_name, username, filiere, niveau')
          .eq('username', urlUsername)
          .single();
        
        if (error || !targetProfile) {
          setUserNotFound(true);
          setLoadingActivity(false);
          return;
        }

        targetUserId = targetProfile.id;
        setIsOwnProfile(targetUserId === user.id);
        setDbProfile(targetProfile);
        if (targetProfile.avatar_url) setAvatarUrl(targetProfile.avatar_url);
        if (targetProfile.cover_url) setCoverUrl(targetProfile.cover_url);

      } else {
        setIsOwnProfile(true);
        const { data: profileData } = await supabase
          .from('profiles')
          .select('avatar_url, cover_url, full_name, username, filiere, niveau')
          .eq('id', user.id)
          .single();
        
        if (profileData) {
          setDbProfile(profileData);
          if (profileData.avatar_url) setAvatarUrl(profileData.avatar_url);
          if (profileData.cover_url) setCoverUrl(profileData.cover_url);
        }
      }

      // 2. Fetch data based on resolved targetUserId
      const { count } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('author_id', targetUserId)
      if (count !== null) setPostCount(count);

      const { data: postsData } = await supabase
        .from('posts')
        .select('*, votes(vote_type)')
        .eq('author_id', targetUserId)
        .order('created_at', { ascending: false });
      if (postsData) setUserPosts(postsData);

      const { data: commentsData } = await supabase
        .from('comments')
        .select('*, posts(title)')
        .eq('author_id', targetUserId)
        .order('created_at', { ascending: false });
      if (commentsData) setUserComments(commentsData);

      setLoadingActivity(false);
    }
    
    fetchProfileData()
  }, [user, urlUsername])

  // --- Profile Edit Logic (Protected by isOwnProfile) ---
  const handleUpdateName = async () => {
    if (!isOwnProfile || !editNameValue.trim() || editNameValue === displayFullName) {
      setIsEditingName(false)
      return
    }
    setIsUpdatingName(true)
    try {
      await supabase.auth.updateUser({ data: { full_name: editNameValue } })
      await supabase.from('profiles').update({ full_name: editNameValue }).eq('id', user.id)
      setDbProfile(prev => ({ ...prev, full_name: editNameValue }))
      setIsEditingName(false)
    } catch (error) {
      alert("Erreur: " + error.message)
    } finally {
      setIsUpdatingName(false)
    }
  }

  const handleUpdateUsername = async () => {
    if (!isOwnProfile) return;
    const formattedUsername = editUsernameValue.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
    if (!formattedUsername || formattedUsername === displayUsername) {
      setIsEditingUsername(false)
      setUsernameError('')
      return
    }
    setIsUpdatingUsername(true)
    setUsernameError('')
    try {
      const { error: dbError } = await supabase.from('profiles').update({ username: formattedUsername }).eq('id', user.id)
      if (dbError) {
        if (dbError.code === '23505') throw new Error("Ce nom d'utilisateur est déjà pris.")
        throw dbError
      }
      setDbProfile(prev => ({ ...prev, username: formattedUsername }))
      setIsEditingUsername(false)
      navigate(`/profile/@${formattedUsername}`, { replace: true }) // Update URL instantly
    } catch (error) {
      setUsernameError(error.message)
    } finally {
      setIsUpdatingUsername(false)
    }
  }

  const openModal = (target) => {
    if (!isOwnProfile) return; // Prevent opening modal on others' profiles
    setUploadTarget(target)
    setIsUploadModalOpen(true)
  }

  const onFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      let imageDataUrl = await readFile(e.target.files[0])
      setImageSrc(imageDataUrl)
      setIsCropping(true)
    }
  }

  const handleCropConfirm = async () => {
    try {
      setIsUploading(true)
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels)
      const fileName = `${user.id}-${Math.random()}.jpg`
      const filePath = `${user.id}/${fileName}`
      const bucket = uploadTarget === 'avatar' ? 'avatars' : 'covers'
      const column = uploadTarget === 'avatar' ? 'avatar_url' : 'cover_url'

      const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, croppedBlob, { contentType: 'image/jpeg' })
      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(filePath)
      const newUrl = publicUrlData.publicUrl

      const { error: updateError } = await supabase.from('profiles').update({ [column]: newUrl }).eq('id', user.id)
      if (updateError) throw updateError

      if (uploadTarget === 'avatar') setAvatarUrl(newUrl); else setCoverUrl(newUrl);
      resetModal()
    } catch (error) {
      alert("Erreur: " + error.message)
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemoveImage = async () => {
    try {
      setIsUploading(true)
      const column = uploadTarget === 'avatar' ? 'avatar_url' : 'cover_url'
      const { error } = await supabase.from('profiles').update({ [column]: null }).eq('id', user.id)
      if (error) throw error
      if (uploadTarget === 'avatar') setAvatarUrl(null); else setCoverUrl(null);
      resetModal()
    } catch (error) {
      alert("Erreur: " + error.message)
    } finally {
      setIsUploading(false)
    }
  }

  const resetModal = () => {
    setIsUploadModalOpen(false); setIsCropping(false); setImageSrc(null); setZoom(1);
  }

  if (userNotFound) {
    return (
      <div className={`min-h-screen transition-colors duration-200 flex flex-col items-center justify-center ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center animate-smooth-appear">
          <div className="text-6xl mb-4">👻</div>
          <h2 className="text-2xl font-bold font-syne mb-2">Utilisateur introuvable</h2>
          <p className="opacity-60">Ce profil n'existe pas ou a été supprimé.</p>
          <button onClick={() => navigate('/feed')} className="mt-6 px-6 py-2 bg-purple-500 text-white rounded-full font-bold">Retour au Feed</button>
        </div>
      </div>
    )
  }

  const displayFullName = dbProfile?.full_name || (isOwnProfile ? user?.user_metadata?.full_name : 'Utilisateur Inconnu');
  const displayUsername = dbProfile?.username || (isOwnProfile ? `user_${user?.id?.substring(0, 6)}` : 'unknown');
  const displayFiliere = dbProfile?.filiere || (isOwnProfile ? user?.user_metadata?.filiere : 'Filière inconnue');
  const displayNiveau = dbProfile?.niveau || (isOwnProfile ? user?.user_metadata?.niveau : 'Niveau inconnu');
  const initialChar = displayFullName.charAt(0).toUpperCase();

  const cropAspect = uploadTarget === 'avatar' ? 1 : 3 / 1;
  const cropShape = uploadTarget === 'avatar' ? 'round' : 'rect';
  const modalTitle = uploadTarget === 'avatar' ? 'Photo de profil' : 'Photo de couverture';
  const hasImage = uploadTarget === 'avatar' ? avatarUrl : coverUrl;

  return (
    <div className={`min-h-screen transition-colors duration-200 relative ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      <Navbar />

      {/* --- UNIFIED UPLOAD MODAL --- */}
      {isUploadModalOpen && isOwnProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-smooth-appear">
          <div className={`w-full ${uploadTarget === 'cover' ? 'max-w-2xl' : 'max-w-sm'} p-6 rounded-3xl shadow-2xl transform transition-all ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            
            {isCropping ? (
              <div className="flex flex-col items-center">
                <h3 className="text-lg font-bold font-syne mb-4">Ajuster la photo</h3>
                <div className={`relative w-full ${uploadTarget === 'cover' ? 'h-48 sm:h-64' : 'h-64'} bg-black rounded-2xl overflow-hidden mb-4`}>
                  <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={cropAspect} cropShape={cropShape} showGrid={false} onCropChange={setCrop} onCropComplete={(_, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)} onZoomChange={setZoom} />
                </div>
                <div className="w-full mb-6 px-2 max-w-sm">
                  <label className="text-xs font-bold opacity-60 mb-2 block uppercase tracking-wider text-center">Zoom</label>
                  <input type="range" value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(e.target.value)} className="w-full accent-purple-500" />
                </div>
                <div className="flex gap-3 w-full max-w-sm">
                  <button onClick={() => setIsCropping(false)} disabled={isUploading} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>Retour</button>
                  <button onClick={handleCropConfirm} disabled={isUploading} className="flex-1 py-3 rounded-xl font-bold transition-all bg-purple-600 hover:bg-purple-500 text-white flex justify-center items-center">
                    {isUploading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Appliquer'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-sm mx-auto">
                <h3 className="text-xl font-bold font-syne text-center mb-6">{modalTitle}</h3>
                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <label htmlFor="modal-image-upload" className={`w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold cursor-pointer transition-all ${isDark ? 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20' : 'bg-purple-50 text-purple-600 hover:bg-purple-100'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      Importer une photo
                    </label>
                    <input id="modal-image-upload" type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                  </div>
                  {hasImage && (
                    <button onClick={handleRemoveImage} disabled={isUploading} className={`w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold transition-all ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      Supprimer la photo
                    </button>
                  )}
                  <button onClick={resetModal} disabled={isUploading} className={`w-full py-3.5 rounded-xl font-bold transition-all mt-2 ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>Annuler</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full animate-smooth-appear">
        
        {/* Cover Photo */}
        <div className={`relative ${isOwnProfile ? 'group cursor-pointer' : ''}`} onClick={() => openModal('cover')}>
          <div className="w-full h-48 sm:h-56 rounded-3xl overflow-hidden relative shadow-lg">
            {coverUrl ? (
              <img src={coverUrl} alt="Cover" className={`w-full h-full object-cover transition-transform duration-300 ${isOwnProfile ? 'group-hover:scale-105' : ''}`} />
            ) : (
              <div className={`absolute inset-0 ${isDark ? 'bg-gradient-to-r from-blue-900 via-purple-900 to-[#07090F]' : 'bg-gradient-to-r from-blue-200 via-indigo-200 to-purple-200'}`}>
                <div className="absolute -top-20 -left-20 w-64 h-64 bg-white/20 rounded-full blur-3xl"></div>
              </div>
            )}
            {isOwnProfile && (
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <svg className="w-8 h-8 text-white mb-1 drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <span className="text-white text-sm font-bold uppercase tracking-wider drop-shadow-md">Modifier la couverture</span>
              </div>
            )}
          </div>
        </div>

        {/* Profile Info */}
        <div className="px-4 sm:px-8 relative">
          <div className="relative -mt-16 sm:-mt-20 flex justify-between items-end">
            
            <div className={`relative z-10 ${isOwnProfile ? 'group cursor-pointer' : ''}`} onClick={() => openModal('avatar')}>
              <div className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full border-8 flex items-center justify-center text-5xl font-bold shadow-xl overflow-hidden relative transition-transform duration-200 ${isOwnProfile ? 'hover:scale-[1.02]' : ''} ${isDark ? 'border-[#07090F] bg-gray-800 text-white' : 'border-[#FAFAFA] bg-white text-gray-800'}`}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  initialChar
                )}
                {isOwnProfile && (
                  <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <svg className="w-8 h-8 text-white mb-1 drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    <span className="text-white text-xs font-bold uppercase tracking-wider drop-shadow-md">Modifier</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="hidden sm:flex gap-8 mb-4">
               <div className="text-center">
                 <span className="block text-3xl font-bold font-syne text-purple-500">{postCount}</span>
                 <span className="text-xs uppercase tracking-wider opacity-60 font-semibold">Posts Publiés</span>
               </div>
            </div>
          </div>

          <div className="mt-6 mb-10">
            {/* FULL NAME */}
            <div className="flex items-center gap-3 mb-1">
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <input type="text" value={editNameValue} onChange={(e) => setEditNameValue(e.target.value)} disabled={isUpdatingName} autoFocus className={`text-3xl font-bold font-syne p-1 rounded-md bg-transparent border-b-2 focus:outline-none w-64 ${isDark ? 'border-purple-500 text-white bg-gray-800/50' : 'border-purple-500 text-gray-900 bg-gray-100'}`} />
                  <button onClick={handleUpdateName} disabled={isUpdatingName} className="text-emerald-500 hover:bg-emerald-500/10 p-2 rounded-lg transition-colors">{isUpdatingName ? <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>}</button>
                  <button onClick={() => setIsEditingName(false)} disabled={isUpdatingName} className="text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
              ) : (
                <div className="flex items-center gap-3 group/name">
                  <h2 className="text-3xl font-bold font-syne">{displayFullName}</h2>
                  {isOwnProfile && (
                    <button onClick={() => { setEditNameValue(displayFullName); setIsEditingName(true); }} className="opacity-0 group-hover/name:opacity-100 transition-opacity p-1.5 text-gray-400 hover:text-purple-500 hover:bg-purple-500/10 rounded-lg">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* USERNAME */}
            <div className="flex flex-col mb-5">
              <div className="flex items-center gap-2 group/username">
                {isEditingUsername ? (
                  <div className="flex items-center gap-2">
                    <span className="text-purple-500 font-bold opacity-80">@</span>
                    <input type="text" value={editUsernameValue} onChange={(e) => setEditUsernameValue(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} disabled={isUpdatingUsername} autoFocus placeholder="username" className={`text-sm font-medium p-1 rounded-md bg-transparent border-b-2 focus:outline-none w-48 ${isDark ? 'border-purple-500 text-white bg-gray-800/50' : 'border-purple-500 text-gray-900 bg-gray-100'}`} />
                    <button onClick={handleUpdateUsername} disabled={isUpdatingUsername} className="text-emerald-500 hover:bg-emerald-500/10 p-1.5 rounded-lg transition-colors">{isUpdatingUsername ? <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>}</button>
                    <button onClick={() => {setIsEditingUsername(false); setUsernameError('');}} disabled={isUpdatingUsername} className="text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg></button>
                  </div>
                ) : (
                  <>
                    <p className="opacity-60 text-sm font-medium">@{displayUsername}</p>
                    {isOwnProfile && (
                      <button onClick={() => { setEditUsernameValue(displayUsername.includes('user_') ? '' : displayUsername); setIsEditingUsername(true); }} className="opacity-0 group-hover/username:opacity-100 transition-opacity p-1 text-gray-400 hover:text-purple-500 hover:bg-purple-500/10 rounded-lg">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                    )}
                  </>
                )}
              </div>
              {usernameError && <span className="text-xs text-red-500 mt-1 font-medium">{usernameError}</span>}
            </div>
            
            <div className="flex gap-3 flex-wrap">
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-purple-100 text-purple-700 border border-purple-200'}`}>🏷️ FSM Label</span>
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}>🎓 {displayFiliere}</span>
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>📈 {displayNiveau}</span>
            </div>
          </div>

          <hr className={`my-8 ${isDark ? 'border-gray-800/60' : 'border-gray-200'}`} />

          {/* ACTIVITY SECTION */}
          <div className="mb-12">
            <div className="flex items-center gap-6 border-b mb-6 border-gray-200 dark:border-gray-800">
              <button onClick={() => setActiveTab('posts')} className={`pb-3 text-lg font-bold transition-all ${activeTab === 'posts' ? 'border-b-2 border-purple-500 text-purple-500' : 'opacity-50 hover:opacity-100'}`}>
                {isOwnProfile ? 'Mes Posts' : 'Posts'} ({userPosts.length})
              </button>
              <button onClick={() => setActiveTab('comments')} className={`pb-3 text-lg font-bold transition-all ${activeTab === 'comments' ? 'border-b-2 border-purple-500 text-purple-500' : 'opacity-50 hover:opacity-100'}`}>
                {isOwnProfile ? 'Mes Commentaires' : 'Commentaires'} ({userComments.length})
              </button>
            </div>

            {loadingActivity ? (
              <div className="text-center py-10 opacity-40 font-medium animate-pulse">Chargement de l'activité...</div>
            ) : (
              <div className="flex flex-col gap-4">
                {activeTab === 'posts' && (
                  userPosts.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">{isOwnProfile ? "Tu n'as encore rien publié." : "Aucun post publié."}</div>
                  ) : (
                    userPosts.map(post => {
                      const score = post.votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
                      return (
                        <div key={post.id} className={`p-5 rounded-2xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100'}`}>
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg leading-tight">{post.title}</h3>
                            <span className="text-xs opacity-50 whitespace-nowrap ml-4">{timeAgo(post.created_at)}</span>
                          </div>
                          {post.content && <p className="text-sm opacity-70 line-clamp-2 mb-3">{post.content}</p>}
                          <div className="flex items-center gap-4 text-xs font-bold opacity-60">
                            <span className={score > 0 ? 'text-emerald-500 opacity-100' : score < 0 ? 'text-red-500 opacity-100' : ''}>
                              {score} Vote{Math.abs(score) !== 1 ? 's' : ''}
                            </span>
                            {post.file_url && <span>📎 PDF Joint</span>}
                          </div>
                        </div>
                      )
                    })
                  )
                )}

                {activeTab === 'comments' && (
                  userComments.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">{isOwnProfile ? "Tu n'as encore rien commenté." : "Aucun commentaire."}</div>
                  ) : (
                    userComments.map(comment => (
                       <div key={comment.id} className={`p-5 rounded-2xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100'}`}>
                          <p className="text-sm opacity-60 mb-2">
                            A commenté sur : <span className="font-bold opacity-100">"{comment.posts?.title || 'Post supprimé'}"</span>
                          </p>
                          <p className="text-[15px] font-medium leading-relaxed mb-3">{comment.content}</p>
                          <span className="text-xs opacity-50">{timeAgo(comment.created_at)}</span>
                       </div>
                    ))
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}