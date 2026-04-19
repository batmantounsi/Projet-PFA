import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, useParams, Link } from 'react-router-dom' 
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'
import Cropper from 'react-easy-crop'
import LevelBadge from '../components/LevelBadge'

import ProPostCard from '../components/ProPostCard'
import PostCard from '../components/PostCard'

const VerifiedBadge = ({ className = "w-6 h-6 inline-block ml-1.5 mb-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
)

const FILIERES = ['Licence Informatique', 'Licence Mathématiques', 'Licence Physique', 'Licence Chimie', 'Licence Sciences de la Vie', 'Master Informatique', 'Master Mathématiques', 'Autre']
const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2']

const timeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.round((new Date() - date) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  if (seconds < 60) return "À l'instant";
  if (minutes < 60) return `${minutes} min`;
  if (hours < 24) return `${hours} h`;
  if (days === 1) return "Hier";
  return date.toLocaleDateString('fr-FR');
}

const createImage = (url) => new Promise((resolve, reject) => { const image = new Image(); image.addEventListener('load', () => resolve(image)); image.addEventListener('error', (error) => reject(error)); image.setAttribute('crossOrigin', 'anonymous'); image.src = url })
async function getCroppedImg(imageSrc, pixelCrop) { const image = await createImage(imageSrc); const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d'); if (!ctx) return null; canvas.width = pixelCrop.width; canvas.height = pixelCrop.height; ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height); return new Promise((resolve) => { canvas.toBlob((file) => resolve(file), 'image/jpeg') }) }
function readFile(file) { return new Promise((resolve) => { const reader = new FileReader(); reader.addEventListener('load', () => resolve(reader.result), false); reader.readAsDataURL(file) }) }

export default function Profile() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  
  const { username: rawUsername } = useParams() 
  const urlUsername = rawUsername?.startsWith('@') ? rawUsername.slice(1) : rawUsername;

  const [isOwnProfile, setIsOwnProfile] = useState(!urlUsername)
  const [userNotFound, setUserNotFound] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)

  const [dbProfile, setDbProfile] = useState(null)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [coverUrl, setCoverUrl] = useState(null)
  
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [uploadTarget, setUploadTarget] = useState('avatar')
  const [isUploading, setIsUploading] = useState(false)
  const [imageSrc, setImageSrc] = useState(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [isCropping, setIsCropping] = useState(false)
  
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [editForm, setEditForm] = useState({ full_name: '', username: '', filiere: '', niveau: '' })
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')

  const [activeTab, setActiveTab] = useState('posts') 
  const [proPosts, setProPosts] = useState([])
  const [userPosts, setUserPosts] = useState([])
  const [userComments, setUserComments] = useState([])
  const [loadingActivity, setLoadingActivity] = useState(true)

  const [friendsTab, setFriendsTab] = useState('all') 
  const [profileFriends, setProfileFriends] = useState([])
  const [currentUserFriendIds, setCurrentUserFriendIds] = useState([])
  const [friendshipStatus, setFriendshipStatus] = useState(null) 
  const [friendshipId, setFriendshipId] = useState(null)
  const [isFriendActionLoading, setIsFriendActionLoading] = useState(false)
  
  // 🚨 NEW: Chat Creation State
  const [isChatLoading, setIsChatLoading] = useState(false)

  const isDark = theme === 'dark'

  useEffect(() => {
    if (!user) return;

    const fetchProfileData = async () => {
      setLoadingProfile(true); setLoadingActivity(true); setUserNotFound(false);

      let targetUserId = user.id;

      if (urlUsername) {
        const { data: targetProfile, error } = await supabase.from('profiles').select('id, avatar_url, cover_url, full_name, username, filiere, niveau, is_verified, xp, selected_badge').eq('username', urlUsername).single();
        if (error || !targetProfile) { setUserNotFound(true); setLoadingProfile(false); setLoadingActivity(false); return; }
        targetUserId = targetProfile.id;
        setIsOwnProfile(targetUserId === user.id);
        setDbProfile(targetProfile);
        setAvatarUrl(targetProfile.avatar_url);
        setCoverUrl(targetProfile.cover_url);
      } else {
        setIsOwnProfile(true);
        const { data: profileData } = await supabase.from('profiles').select('id, avatar_url, cover_url, full_name, username, filiere, niveau, is_verified, xp, selected_badge').eq('id', user.id).single();
        if (profileData) { setDbProfile(profileData); setAvatarUrl(profileData.avatar_url); setCoverUrl(profileData.cover_url); }
      }

      await fetchFriendData(targetUserId);
      setLoadingProfile(false); 

      const { data: proPostsData } = await supabase.from('pro_posts').select('*, profiles!author_id(full_name, username, avatar_url, is_verified, filiere, niveau, selected_badge), pro_votes(user_id, vote_type), pro_comments(id)').or(`author_id.eq.${targetUserId},reposted_by.cs.{${targetUserId}}`).order('created_at', { ascending: false });
      if (proPostsData) {
        const enhancedProData = proPostsData.map(post => ({
          ...post,
          reposted_by: post.reposted_by || [],
          repostCount: (post.reposted_by || []).length,
          isReposted: (post.reposted_by || []).includes(user?.id),
          isRepostedByTarget: targetUserId !== post.author_id && (post.reposted_by || []).includes(targetUserId)
        }));
        setProPosts(enhancedProData);
      }

      const { data: postsData } = await supabase
        .from('posts')
        .select('*, profiles!author_id(full_name, username, avatar_url, is_verified, filiere, niveau, selected_badge), votes(user_id, vote_type), comments(id)')
        .or(`author_id.eq.${targetUserId},reposted_by.cs.{${targetUserId}}`) 
        .order('created_at', { ascending: false });

      if (postsData) {
        const enhancedData = postsData.map(post => ({
          ...post,
          reposted_by: post.reposted_by || [],
          repostCount: (post.reposted_by || []).length,
          isReposted: (post.reposted_by || []).includes(user?.id),
          isRepostedByTarget: targetUserId !== post.author_id && (post.reposted_by || []).includes(targetUserId)
        }));
        setUserPosts(enhancedData);
      }

      const { data: commentsData } = await supabase.from('comments').select('*, posts(title)').eq('author_id', targetUserId).order('created_at', { ascending: false });
      if (commentsData) setUserComments(commentsData);

      setLoadingActivity(false); 
    }
    
    fetchProfileData()

    const sub = supabase.channel(`profile_${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () => { if (dbProfile) fetchFriendData(dbProfile.id); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_posts' }, fetchProfileData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_votes' }, fetchProfileData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, fetchProfileData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, fetchProfileData)
      .subscribe();

    return () => supabase.removeChannel(sub);
  }, [user, urlUsername, dbProfile?.id])

  const fetchFriendData = async (targetUserId) => {
    const { data: targetFriendsData } = await supabase.from('friendships').select(`id, status, requester_id, receiver_id, requester:profiles!requester_id(id, full_name, username, avatar_url, is_verified), receiver:profiles!receiver_id(id, full_name, username, avatar_url, is_verified)`).or(`requester_id.eq.${targetUserId},receiver_id.eq.${targetUserId}`).eq('status', 'accepted');
    if (targetFriendsData) setProfileFriends(targetFriendsData.map(f => f.requester_id === targetUserId ? f.receiver : f.requester));

    if (user.id !== targetUserId) {
      const { data: myFriendsData } = await supabase.from('friendships').select('requester_id, receiver_id').or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`).eq('status', 'accepted');
      if (myFriendsData) setCurrentUserFriendIds(myFriendsData.map(f => f.requester_id === user.id ? f.receiver_id : f.requester_id));

      const { data: relData } = await supabase.from('friendships').select('*').or(`and(requester_id.eq.${user.id},receiver_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},receiver_id.eq.${user.id})`).single();
      if (relData) {
        setFriendshipId(relData.id);
        if (relData.status === 'accepted') setFriendshipStatus('friends');
        else if (relData.requester_id === user.id) setFriendshipStatus('pending_sent');
        else setFriendshipStatus('pending_received');
      } else { setFriendshipStatus(null); setFriendshipId(null); }
    }
  }

  const handleFriendAction = async (action) => {
    setIsFriendActionLoading(true);
    try {
      if (action === 'add') await supabase.from('friendships').insert([{ requester_id: user.id, receiver_id: dbProfile.id }]);
      else if (action === 'accept') await supabase.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
      else if (action === 'cancel' || action === 'reject' || action === 'unfriend') await supabase.from('friendships').delete().eq('id', friendshipId);
      await fetchFriendData(dbProfile.id);
    } catch (error) { console.error(error); }
    setIsFriendActionLoading(false);
  }

  // 🚨 NEW: Chat Creation Logic
  const handleStartChat = async () => {
    if (!dbProfile) return;
    setIsChatLoading(true);
    
    // Sort IDs alphabetically to prevent duplicate (A,B) and (B,A) rooms
    const [user1, user2] = [user.id, dbProfile.id].sort();

    // Try to insert. If it exists, Supabase throws a silent unique constraint error which we can ignore
    await supabase.from('direct_chats').insert({
      user1_id: user1,
      user2_id: user2
    });

    setIsChatLoading(false);
    navigate('/messages');
  }

  // --- INTERACTIVITY ACTIONS ---
  const handleVotePro = async (postId, currentVote, voteValue) => {
    setProPosts(currentPosts => currentPosts.map(post => {
      if (post.id !== postId) return post;
      let newVotes = [...(post.pro_votes || [])];
      const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);
      if (currentVote === voteValue) { if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1); } 
      else if (currentVote !== 0) { if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue; } 
      else { newVotes.push({ user_id: user.id, vote_type: voteValue }); }
      return { ...post, pro_votes: newVotes };
    }));
    if (currentVote === voteValue) await supabase.from('pro_votes').delete().match({ post_id: postId, user_id: user.id });
    else if (currentVote !== 0) await supabase.from('pro_votes').update({ vote_type: voteValue }).match({ post_id: postId, user_id: user.id });
    else await supabase.from('pro_votes').insert({ post_id: postId, user_id: user.id, vote_type: voteValue });
  }

  const handleRepostToggle = async (postId) => {
    const post = proPosts.find(p => p.id === postId)
    if (!post) return
    const currentReposters = post.reposted_by || []
    const isCurrentlyReposted = currentReposters.includes(user.id)
    let newReposters = isCurrentlyReposted ? currentReposters.filter(id => id !== user.id) : [...currentReposters, user.id]
    setProPosts(currentPosts => currentPosts.map(p => { if (p.id === postId) return { ...p, reposted_by: newReposters, isReposted: !isCurrentlyReposted, repostCount: newReposters.length }; return p; }));
    await supabase.rpc('toggle_repost', { p_post_id: postId, p_user_id: user.id });
  }
  
  const handleRepostStandard = async (postId) => {
    const post = userPosts.find(p => p.id === postId)
    if (!post) return
    const currentReposters = post.reposted_by || []
    const isCurrentlyReposted = currentReposters.includes(user.id)
    let newReposters = isCurrentlyReposted ? currentReposters.filter(id => id !== user.id) : [...currentReposters, user.id]

    setUserPosts(currentPosts => currentPosts.map(p => {
      if (p.id === postId) return { ...p, reposted_by: newReposters, isReposted: !isCurrentlyReposted, repostCount: newReposters.length };
      return p;
    }));

    await supabase.rpc('toggle_standard_repost', { p_post_id: postId, p_user_id: user.id });
  }

  const handleDeleteProPost = async (postId) => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer ce post ?")) return;
    setProPosts(current => current.filter(p => p.id !== postId));
    await supabase.from('pro_posts').delete().eq('id', postId);
  }

  const handleVoteStandard = async (postId, currentVote, voteValue) => {
    setUserPosts(currentPosts => currentPosts.map(post => {
      if (post.id !== postId) return post;
      let newVotes = [...(post.votes || [])];
      const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);
      if (currentVote === voteValue) { if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1); } 
      else if (currentVote !== 0) { if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue; } 
      else { newVotes.push({ user_id: user.id, vote_type: voteValue }); }
      return { ...post, votes: newVotes };
    }));
    if (currentVote === voteValue) await supabase.from('votes').delete().match({ post_id: postId, user_id: user.id });
    else if (currentVote !== 0) await supabase.from('votes').update({ vote_type: voteValue }).match({ post_id: postId, user_id: user.id });
    else await supabase.from('votes').insert({ post_id: postId, user_id: user.id, vote_type: voteValue });
  }

  const handleDeleteStandardPost = async (postId) => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer ce post ?")) return;
    setUserPosts(current => current.filter(p => p.id !== postId));
    await supabase.from('posts').delete().eq('id', postId);
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setIsSavingProfile(true)
    setProfileError('')
    const formattedUsername = editForm.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
    try {
      const { error: dbError } = await supabase.from('profiles').update({ full_name: editForm.full_name, username: formattedUsername, filiere: editForm.filiere || null, niveau: editForm.niveau || null }).eq('id', user.id)
      if (dbError) throw dbError
      await supabase.auth.updateUser({ data: { full_name: editForm.full_name } })
      setDbProfile(prev => ({ ...prev, full_name: editForm.full_name, username: formattedUsername, filiere: editForm.filiere, niveau: editForm.niveau }))
      setIsEditProfileOpen(false)
      if (formattedUsername !== dbProfile?.username && urlUsername) navigate(`/profile/@${formattedUsername}`, { replace: true }) 
    } catch (error) { setProfileError(error.message) } finally { setIsSavingProfile(false) }
  }

  const openModal = (target) => { if (!isOwnProfile) return; setUploadTarget(target); setIsUploadModalOpen(true); }
  const onFileChange = async (e) => { if (e.target.files && e.target.files.length > 0) { setImageSrc(await readFile(e.target.files[0])); setIsCropping(true); } }
  
  const handleCropConfirm = async () => {
    try {
      setIsUploading(true)
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels)
      const filePath = `${user.id}/${user.id}-${Math.random()}.jpg`
      const bucket = uploadTarget === 'avatar' ? 'avatars' : 'covers'
      const column = uploadTarget === 'avatar' ? 'avatar_url' : 'cover_url'
      await supabase.storage.from(bucket).upload(filePath, croppedBlob, { contentType: 'image/jpeg' })
      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
      await supabase.from('profiles').update({ [column]: data.publicUrl }).eq('id', user.id)
      if (uploadTarget === 'avatar') setAvatarUrl(data.publicUrl); else setCoverUrl(data.publicUrl);
      resetModal()
    } catch (error) { alert(error.message) } finally { setIsUploading(false) }
  }

  const handleRemoveImage = async () => {
    try {
      setIsUploading(true)
      const column = uploadTarget === 'avatar' ? 'avatar_url' : 'cover_url'
      await supabase.from('profiles').update({ [column]: null }).eq('id', user.id)
      if (uploadTarget === 'avatar') setAvatarUrl(null); else setCoverUrl(null);
      resetModal()
    } catch (error) { alert(error.message) } finally { setIsUploading(false) }
  }

  const resetModal = () => { setIsUploadModalOpen(false); setIsCropping(false); setImageSrc(null); setZoom(1); }
  const openEditProfile = () => { setEditForm({ full_name: displayFullName, username: displayUsername, filiere: displayFiliere !== 'Filière inconnue' ? displayFiliere : '', niveau: displayNiveau !== 'Niveau inconnu' ? displayNiveau : '' }); setIsEditProfileOpen(true) }

  if (userNotFound) return (
    <div className={`min-h-screen flex flex-col items-center justify-center ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center animate-smooth-appear">
        <div className="text-6xl mb-4">👻</div>
        <h2 className="text-2xl font-bold font-syne mb-2">Utilisateur introuvable</h2>
        <button onClick={() => navigate('/feed')} className="mt-6 px-6 py-2 bg-[var(--accent)] text-white rounded-full font-bold shadow-lg shadow-[var(--accent-glow)]">Retour au Feed</button>
      </div>
    </div>
  )

  if (loadingProfile) return (
    <div className={`min-h-screen ${isDark ? 'bg-[#07090F]' : 'bg-[#FAFAFA]'}`}>
      <Navbar />
      <div className="flex justify-center items-center h-[50vh]"><div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
    </div>
  )

  const displayFullName = dbProfile?.full_name || (isOwnProfile ? user?.user_metadata?.full_name : 'Utilisateur Inconnu');
  const displayUsername = dbProfile?.username || (isOwnProfile ? `user_${user?.id?.substring(0, 6)}` : 'unknown');
  const displayFiliere = dbProfile?.filiere || (isOwnProfile ? user?.user_metadata?.filiere : 'Filière inconnue');
  const displayNiveau = dbProfile?.niveau || (isOwnProfile ? user?.user_metadata?.niveau : 'Niveau inconnu');
  const initialChar = displayFullName.charAt(0).toUpperCase();

  const cropAspect = uploadTarget === 'avatar' ? 1 : 3 / 1;
  const cropShape = uploadTarget === 'avatar' ? 'round' : 'rect';
  const modalTitle = uploadTarget === 'avatar' ? 'Photo de profil' : 'Photo de couverture';
  const hasImage = uploadTarget === 'avatar' ? avatarUrl : coverUrl;

  const mutualFriendsList = profileFriends.filter(f => currentUserFriendIds.includes(f.id));
  const activeFriendsList = friendsTab === 'all' ? profileFriends : mutualFriendsList;

  const PostSkeleton = () => (
    <div className={`relative overflow-hidden p-5 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
      <div className={`absolute inset-0 z-10 animate-shimmer ${isDark ? 'bg-gradient-to-r from-transparent via-white/[0.03] to-transparent' : 'bg-gradient-to-r from-transparent via-black/[0.03] to-transparent'}`}></div>
      <div className="flex items-center gap-4 mb-4 relative z-0">
        <div className={`w-12 h-12 rounded-full flex-shrink-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        <div className="flex flex-col gap-2 w-full">
          <div className={`h-3 w-1/3 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
          <div className={`h-2 w-1/4 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        </div>
      </div>
      <div className={`h-12 w-full rounded-xl relative z-0 ${isDark ? 'bg-gray-800/30' : 'bg-gray-100/50'}`}></div>
    </div>
  )

  return (
    <div className={`min-h-screen transition-colors duration-200 relative ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      {/* --- MODALS --- */}
      {isEditProfileOpen && isOwnProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade">
          <div className={`w-full max-w-md p-6 sm:p-8 rounded-3xl shadow-2xl transform transition-all animate-modal-pop ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            <h3 className="text-2xl font-bold font-syne mb-6">Modifier le profil</h3>
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
              <div><label className="uni-label">Nom d'affichage</label><input type="text" className="uni-input" value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value})} required /></div>
              <div><label className="uni-label">Nom d'utilisateur</label><input type="text" className="uni-input" value={editForm.username} onChange={e => setEditForm({...editForm, username: e.target.value})} required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="uni-label">Filière</label><select className="uni-input" value={editForm.filiere} onChange={e => setEditForm({...editForm, filiere: e.target.value})}><option value="">Non spécifié</option>{FILIERES.map(f => <option key={f} value={f}>{f}</option>)}</select></div>
                <div><label className="uni-label">Niveau</label><select className="uni-input" value={editForm.niveau} onChange={e => setEditForm({...editForm, niveau: e.target.value})}><option value="">Non spécifié</option>{NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              </div>
              {profileError && <div className="text-red-500 text-sm font-medium mt-2">{profileError}</div>}
              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setIsEditProfileOpen(false)} disabled={isSavingProfile} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>Annuler</button>
                <button type="submit" disabled={isSavingProfile} className="flex-1 py-3 rounded-xl font-bold transition-all bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white flex justify-center items-center shadow-lg shadow-[var(--accent-glow)]">
                  {isSavingProfile ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isUploadModalOpen && isOwnProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade">
          <div className={`w-full ${uploadTarget === 'cover' ? 'max-w-2xl' : 'max-w-sm'} p-6 rounded-3xl shadow-2xl transform transition-all animate-modal-pop ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            {isCropping ? (
              <div className="flex flex-col items-center">
                <h3 className="text-lg font-bold font-syne mb-4">Ajuster la photo</h3>
                <div className={`relative w-full ${uploadTarget === 'cover' ? 'h-48 sm:h-64' : 'h-64'} bg-black rounded-2xl overflow-hidden mb-4 shadow-inner`}><Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={cropAspect} cropShape={cropShape} showGrid={false} onCropChange={setCrop} onCropComplete={(_, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)} onZoomChange={setZoom} /></div>
                <div className="w-full mb-6 px-2 max-w-sm">
                  <label className="text-xs font-bold opacity-60 mb-2 block uppercase tracking-wider text-center">Zoom</label>
                  <input type="range" value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(e.target.value)} className="w-full accent-[var(--accent)]" />
                </div>
                <div className="flex gap-3 w-full max-w-sm">
                  <button onClick={() => setIsCropping(false)} disabled={isUploading} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>Retour</button>
                  <button onClick={handleCropConfirm} disabled={isUploading} className="flex-1 py-3 rounded-xl font-bold transition-all bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white flex justify-center items-center shadow-lg shadow-[var(--accent-glow)]">
                    {isUploading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Appliquer'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-sm mx-auto">
                <h3 className="text-xl font-bold font-syne text-center mb-6">{modalTitle}</h3>
                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <label htmlFor="modal-image-upload" className={`w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold cursor-pointer transition-all active:scale-95 bg-[var(--accent-dim)] text-[var(--accent)] hover:bg-[var(--accent-glow)]`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> Importer une photo
                    </label>
                    <input id="modal-image-upload" type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                  </div>
                  {hasImage && (
                    <button onClick={handleRemoveImage} disabled={isUploading} className={`w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold transition-all active:scale-95 ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> Supprimer la photo
                    </button>
                  )}
                  <button onClick={resetModal} disabled={isUploading} className={`w-full py-3.5 rounded-xl font-bold transition-all mt-2 ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>Annuler</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MAIN TWO-COLUMN LAYOUT --- */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full flex flex-col lg:flex-row gap-8 animate-smooth-appear">
        
        {/* LEFT COLUMN: Profile & Activity */}
        <div className="flex-1 min-w-0 flex flex-col">
          
          {/* PROFILE HEADER / BANNER */}
          <div className={`relative ${isOwnProfile ? 'group cursor-pointer' : ''}`} onClick={() => openModal('cover')}>
            <div className="w-full h-48 sm:h-64 rounded-3xl overflow-hidden relative shadow-lg">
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

          <div className="px-4 sm:px-8 relative mb-10">
            <div className="relative -mt-16 sm:-mt-20 flex justify-between items-end">
              
              {/* THE AVATAR */}
              <div className="relative z-10">
                <div className={`${isOwnProfile ? 'group cursor-pointer' : ''}`} onClick={() => openModal('avatar')}>
                  <div className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full border-8 flex items-center justify-center text-5xl font-bold shadow-xl overflow-hidden relative transition-transform duration-200 ${isOwnProfile ? 'hover:scale-[1.02]' : ''} ${isDark ? 'border-[#07090F] bg-[var(--surface2)] text-white' : 'border-[#FAFAFA] bg-white text-gray-800'}`}>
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
              </div>
              
              {/* FIXED STATS & BUTTONS LAYOUT */}
              <div className="flex gap-6 sm:gap-8 mb-4 items-center">
                <div className="text-center hidden sm:block">
                  <span className="block text-3xl font-bold font-syne text-[var(--accent)]">{profileFriends.length}</span>
                  <span className="text-xs uppercase tracking-wider opacity-60 font-semibold">Amis</span>
                </div>
                
                {/* DYNAMIC ACTION BUTTONS */}
                {isOwnProfile ? (
                  <button onClick={openEditProfile} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95 border ${isDark ? 'bg-white/5 border-white/10 hover:bg-white/10 text-white' : 'bg-black/5 border-black/10 hover:bg-black/10 text-black'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    Modifier profil
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    
                    {/* 🚨 NEW: MESSAGE BUTTON */}
                    <button 
                      onClick={handleStartChat} 
                      disabled={isChatLoading}
                      className={`group flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white ${isDark ? 'bg-transparent' : 'bg-transparent'}`}
                    >
                      {isChatLoading ? (
                        <div className="w-4 h-4 border-2 border-[var(--accent)] group-hover:border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      )}
                      Message
                    </button>

                    {friendshipStatus === 'friends' && (
                       <button disabled={isFriendActionLoading} onClick={() => handleFriendAction('unfriend')} className={`group flex items-center justify-center w-[120px] px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 border ${isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-500' : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-red-50 hover:border-red-200 hover:text-red-600'}`}>
                         <span className="group-hover:hidden">✓ Amis</span>
                         <span className="hidden group-hover:inline">Retirer</span>
                       </button>
                    )}
                    {friendshipStatus === 'pending_sent' && (
                       <button disabled={isFriendActionLoading} onClick={() => handleFriendAction('cancel')} className={`group flex items-center justify-center w-[160px] px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 border ${isDark ? 'bg-white/5 border-white/10 text-white hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-500' : 'bg-black/5 border-black/10 text-black hover:bg-red-50 hover:border-red-200 hover:text-red-600'}`}>
                         <span className="group-hover:hidden">Demande envoyée</span>
                         <span className="hidden group-hover:inline">Annuler</span>
                       </button>
                    )}
                    {friendshipStatus === 'pending_received' && (
                      <div className="flex items-center gap-2 w-[160px] justify-end">
                         <button disabled={isFriendActionLoading} onClick={() => handleFriendAction('accept')} className="flex-1 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 bg-[var(--accent)] hover:brightness-110 text-white shadow-md shadow-[var(--accent-glow)]">Accepter</button>
                         <button disabled={isFriendActionLoading} onClick={() => handleFriendAction('reject')} className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 border ${isDark ? 'bg-white/5 border-white/10 hover:bg-white/10 text-white' : 'bg-black/5 border-black/10 hover:bg-black/10 text-black'}`}>Refuser</button>
                      </div>
                    )}
                    {!friendshipStatus && (
                       <button disabled={isFriendActionLoading} onClick={() => handleFriendAction('add')} className="flex items-center justify-center w-[160px] gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 bg-[var(--accent)] hover:brightness-110 text-white shadow-md shadow-[var(--accent-glow)]">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
                         Ajouter en ami
                       </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-5">
                <h2 className="text-3xl font-bold font-syne flex items-center mb-1">
                  {displayFullName}
                  {dbProfile?.is_verified && <VerifiedBadge />}
                </h2>
                <p className="opacity-60 text-sm font-medium">@{displayUsername}</p>
              </div>
              
              <div className="flex gap-3 flex-wrap">
                <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-[var(--accent-dim)] text-[var(--accent)] border border-[var(--accent)]/20' : 'bg-[var(--accent-dim)] text-[var(--accent)] border border-[var(--accent)]/20'}`}>🏷️ FSM Label</span>
                {displayFiliere && displayFiliere !== 'Filière inconnue' && (
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}>🎓 {displayFiliere}</span>
                )}
                {displayNiveau && displayNiveau !== 'Niveau inconnu' && (
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>📈 {displayNiveau}</span>
                )}
              </div>
            </div>
          </div>

          <hr className={`mb-8 ${isDark ? 'border-gray-800/60' : 'border-gray-200'}`} />

          {/* Activity Feeds */}
          <div className="mb-12">
            
            {/* --- TAB HEADERS --- */}
            <div className="flex items-center gap-6 border-b mb-6 border-gray-200 dark:border-gray-800 overflow-x-auto hide-scrollbar">
              <button onClick={() => setActiveTab('posts')} className={`pb-3 text-lg font-bold transition-all whitespace-nowrap ${activeTab === 'posts' ? 'border-b-2 border-[var(--accent)] text-[var(--accent)]' : 'opacity-50 hover:opacity-100'}`}>
                Social ({userPosts.length})
              </button>
              <button onClick={() => setActiveTab('pro_posts')} className={`pb-3 text-lg font-bold transition-all whitespace-nowrap ${activeTab === 'pro_posts' ? 'border-b-2 border-[var(--accent)] text-[var(--accent)]' : 'opacity-50 hover:opacity-100'}`}>
                Network ({proPosts.length})
              </button>
              <button onClick={() => setActiveTab('comments')} className={`pb-3 text-lg font-bold transition-all whitespace-nowrap ${activeTab === 'comments' ? 'border-b-2 border-[var(--accent)] text-[var(--accent)]' : 'opacity-50 hover:opacity-100'}`}>
                Commentaires ({userComments.length})
              </button>
            </div>

            {loadingActivity ? (
              <div className="flex flex-col gap-4">
                <PostSkeleton /><PostSkeleton />
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                
                {/* --- TAB: SOCIAL (STANDARD CAMPUS POSTS) --- */}
                {activeTab === 'posts' && (
                  userPosts.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">Aucune publication sur le campus social.</div>
                  ) : (
                    userPosts.map(post => (
                      <PostCard 
                        key={post.id}
                        post={post}
                        user={user}
                        isDark={isDark}
                        onVote={handleVoteStandard}
                        onRepost={handleRepostStandard}
                        onDelete={handleDeleteStandardPost}
                        isRepostContext={post.isRepostedByTarget}
                        reposterName={dbProfile?.full_name} 
                      />
                    ))
                  )
                )}

                {/* --- TAB: NETWORK (PRO POSTS) --- */}
                {activeTab === 'pro_posts' && (
                  proPosts.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">Aucune publication sur le réseau pro.</div>
                  ) : (
                    proPosts.map(post => (
                      <ProPostCard 
                        key={`${post.id}-${post.isRepostedByTarget ? 'repost' : 'orig'}`}
                        post={post}
                        user={user}
                        isDark={isDark}
                        onVote={handleVotePro}
                        onRepost={handleRepostToggle}
                        onDelete={handleDeleteProPost}
                        isRepostContext={post.isRepostedByTarget}
                        reposterName={dbProfile?.full_name}
                      />
                    ))
                  )
                )}

                {/* --- TAB: COMMENTAIRES --- */}
                {activeTab === 'comments' && (
                  userComments.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">Aucun commentaire.</div>
                  ) : (
                    userComments.map(comment => (
                       <div key={comment.id} className={`p-5 rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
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

        {/* RIGHT COLUMN: Sidebar Widgets */}
        <aside className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-6">
          <LevelBadge xp={dbProfile?.xp || 0} isOwnProfile={isOwnProfile} selectedBadgeId={dbProfile?.selected_badge} />
          
          <div className={`p-6 rounded-3xl border ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-bold font-syne text-lg">Amis <span className="text-[var(--accent)] ml-1">{profileFriends.length}</span></h3>
            </div>

            <div className={`flex p-1 rounded-xl mb-5 ${isDark ? 'bg-gray-800/40' : 'bg-gray-100'}`}>
              <button onClick={() => setFriendsTab('all')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${friendsTab === 'all' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'opacity-60 hover:opacity-100'}`}>
                Tous
              </button>
              {!isOwnProfile && (
                <button onClick={() => setFriendsTab('mutual')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${friendsTab === 'mutual' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'opacity-60 hover:opacity-100'}`}>
                  En commun <span className="bg-[var(--accent-dim)] px-1.5 rounded-md text-[9px]">{mutualFriendsList.length}</span>
                </button>
              )}
            </div>

            {activeFriendsList.length === 0 ? (
              <div className="text-center py-6 opacity-40 text-sm font-medium">
                {friendsTab === 'all' ? "Aucun ami pour le moment." : "Aucun ami en commun."}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {activeFriendsList.slice(0, 9).map(friend => (
                  <Link to={`/profile/@${friend.username}`} key={friend.id} className="flex flex-col items-center gap-1.5 cursor-pointer group">
                    <div className={`w-full aspect-square rounded-xl flex items-center justify-center font-bold text-lg overflow-hidden border shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:shadow-md group-hover:border-[var(--accent)] ${isDark ? 'border-gray-800 bg-[var(--surface2)] text-[var(--accent)]' : 'border-gray-200 bg-gray-100 text-[var(--accent)]'}`}>
                      {friend.avatar_url ? <img src={friend.avatar_url} alt={friend.full_name} className="w-full h-full object-cover" loading="lazy" /> : friend.full_name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <span className="text-[11px] font-bold opacity-70 group-hover:opacity-100 group-hover:text-[var(--accent)] truncate w-full text-center transition-colors">
                      {friend.full_name.split(' ')[0]}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>

      </main>
    </div>
  )
}