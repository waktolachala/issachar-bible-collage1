import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Heart,
  Image as ImageIcon,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { DEFAULT_NEWS_POSTS } from '../data/ibcData';
import {
  resolveUserIdentityMeta,
  signInWithFacebook,
  signInWithGoogle,
} from '../lib/firebase';
import {
  addNewsComment,
  createNewsPost,
  deleteNewsComment,
  deleteNewsPost,
  listAllNewsComments,
  listAllNewsLikes,
  listCommentAdminMetaAdmin,
  toggleHideNewsCommentAdmin,
  toggleNewsLike,
  updateNewsPost,
  type CommentAdminMetaRecord,
  type NewsCategory,
  type NewsCommentRecord,
  type NewsLikeRecord,
  type NewsMediaType,
  type NewsPostRecord,
} from '../lib/ibcService';

export interface UnifiedNewsItem {
  id: string;
  title: string;
  body: string;
  mediaType: NewsMediaType;
  mediaUrl?: string;
  videoDurationSeconds?: number;
  category: NewsCategory;
  authorName: string;
  dateLabel: string;
}

const MAX_VIDEO_SECONDS = 240; // 4 minutes max
const MAX_IMAGE_DATA_LENGTH = 440000;

export function formatVideoDuration(seconds?: number): string {
  const s = Math.max(0, Math.min(MAX_VIDEO_SECONDS, Math.round(Number(seconds) || 0)));
  if (!s) return '≤ 4:00';
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function toVideoEmbed(
  rawUrl?: string
): { kind: 'iframe' | 'video'; src: string } | null {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  // Direct MP4 / WebM / OGG video files
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: 'video', src: url };
  }

  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        if (v) return { kind: 'iframe', src: `https://www.youtube.com/embed/${encodeURIComponent(v)}` };
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${encodeURIComponent(id)}` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { kind: 'iframe', src: url };
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').split('/')[0];
      if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${encodeURIComponent(id)}` };
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }
    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      return { kind: 'iframe', src: url };
    }
  } catch {
    return null;
  }

  return null;
}

export function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image file.'));
      img.onload = () => {
        const attempt = (maxWidth: number, quality: number): string => {
          const scale = Math.min(1, maxWidth / (img.width || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return '';
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL('image/jpeg', quality);
        };

        let dataUrl = attempt(1024, 0.72);
        if (dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
          dataUrl = attempt(800, 0.58);
        }
        if (dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
          dataUrl = attempt(640, 0.48);
        }
        if (!dataUrl || dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
          reject(new Error('Image is still too large after compression. Try a smaller photo or paste an image URL.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function categoryLabel(cat: NewsCategory): string {
  switch (cat) {
    case 'campus':
      return 'Campus';
    case 'event':
      return 'Event';
    case 'sermon':
      return 'Teaching';
    case 'announcement':
      return 'Notice';
    default:
      return 'News';
  }
}

function formatPostDate(post: NewsPostRecord): string {
  try {
    if (post.createdAt && typeof post.createdAt.toDate === 'function') {
      return post.createdAt.toDate().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  } catch {
    // ignore formatting errors
  }
  return 'Recent Post';
}

function formatCommentDate(c: NewsCommentRecord): string {
  try {
    if (c.createdAt && typeof c.createdAt.toDate === 'function') {
      return c.createdAt.toDate().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    // ignore
  }
  return 'Just now';
}

function buildSocialShareLinks(item: UnifiedNewsItem) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://issacharbiblecollege.org';
  const shareUrl = `${origin}/#home`;
  const summary = `${item.title} — ISSACHOR BIBLE COLLEGE\n${item.body.slice(0, 140)}...\n${shareUrl}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(summary);
  const encodedTitle = encodeURIComponent(`${item.title} — ISSACHOR BIBLE COLLEGE`);

  return {
    shareUrl,
    summary,
    whatsapp: `https://wa.me/?text=${encodedText}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedText}`,
  };
}

interface HomeNewsSectionProps {
  posts: NewsPostRecord[];
  currentUser?: User | null;
  currentUserName?: string;
  isAdmin?: boolean;
  canModerateComments?: boolean;
  onRequireSignIn?: () => void;
  onOpenCPanel?: () => void;
}

export function HomeNewsSection({
  posts,
  currentUser = null,
  currentUserName = '',
  isAdmin = false,
  canModerateComments = false,
  onRequireSignIn,
  onOpenCPanel,
}: HomeNewsSectionProps) {
  const [filter, setFilter] = useState<'all' | NewsMediaType>('all');
  const [selectedPost, setSelectedPost] = useState<UnifiedNewsItem | null>(null);
  const [openSharePostId, setOpenSharePostId] = useState<string | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);

  const [likes, setLikes] = useState<NewsLikeRecord[]>([]);
  const [comments, setComments] = useState<NewsCommentRecord[]>([]);
  const [adminMetaMap, setAdminMetaMap] = useState<Record<string, CommentAdminMetaRecord>>({});
  const [likingId, setLikingId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [socialAuthLoading, setSocialAuthLoading] = useState<'google' | 'facebook' | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [togglingHideId, setTogglingHideId] = useState<string | null>(null);
  const [socialNotice, setSocialNotice] = useState('');
  const typingStartRef = useRef<number | null>(null);

  const canSeeHiddenComments = Boolean(isAdmin || canModerateComments);

  const loadSocialData = useCallback(async () => {
    const [likeRows, commentRows, adminMeta] = await Promise.all([
      listAllNewsLikes().catch(() => []),
      listAllNewsComments().catch(() => []),
      isAdmin ? listCommentAdminMetaAdmin().catch(() => ({})) : Promise.resolve({}),
    ]);
    setLikes(likeRows);
    setComments(commentRows);
    setAdminMetaMap(adminMeta);
  }, [isAdmin]);

  useEffect(() => {
    void loadSocialData();
  }, [loadSocialData]);

  const likesByPost = useMemo(() => {
    const map = new Map<string, NewsLikeRecord[]>();
    for (const l of likes) {
      const arr = map.get(l.postId) || [];
      arr.push(l);
      map.set(l.postId, arr);
    }
    return map;
  }, [likes]);

  const commentsByPost = useMemo(() => {
    const map = new Map<string, NewsCommentRecord[]>();
    for (const c of comments) {
      if (c.isHiddenByAdmin && !canSeeHiddenComments) continue;
      const arr = map.get(c.postId) || [];
      arr.push(c);
      map.set(c.postId, arr);
    }
    return map;
  }, [comments, canSeeHiddenComments]);

  const items: UnifiedNewsItem[] = useMemo(() => {
    if (posts.length > 0) {
      return posts.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        mediaType: p.mediaType,
        mediaUrl: p.mediaUrl,
        videoDurationSeconds: p.videoDurationSeconds,
        category: p.category,
        authorName: p.authorName,
        dateLabel: formatPostDate(p),
      }));
    }
    return DEFAULT_NEWS_POSTS;
  }, [posts]);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.mediaType === filter);
  }, [items, filter]);

  const showNotice = (msg: string) => {
    setSocialNotice(msg);
    setTimeout(() => setSocialNotice(''), 4500);
  };

  const handleLikeClick = async (item: UnifiedNewsItem) => {
    if (!currentUser) {
      showNotice('Sign in with Google, Facebook, or your portal account to like posts.');
      onRequireSignIn?.();
      return;
    }
    setLikingId(item.id);
    try {
      const existingLikes = likesByPost.get(item.id) || [];
      const currentlyLiked = existingLikes.some((l) => l.userId === currentUser.uid);
      await toggleNewsLike(
        item.id,
        currentUser.uid,
        currentUserName || currentUser.displayName || currentUser.email || 'IBC Member',
        currentlyLiked
      );
      await loadSocialData();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to update like.');
    } finally {
      setLikingId(null);
    }
  };

  const handleSocialCommentAuth = async (provider: 'google' | 'facebook') => {
    setSocialAuthLoading(provider);
    try {
      if (provider === 'google') {
        await signInWithGoogle();
        showNotice('Verified with Google. You can now post your locked community comment.');
      } else {
        await signInWithFacebook();
        showNotice('Verified with Facebook. You can now post your locked community comment.');
      }
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain') {
        showNotice(
          provider === 'facebook'
            ? 'Facebook Sign-In requires provider activation in Firebase Console. Please sign in with Google or your Portal account.'
            : 'Google Sign-In is not authorized on this domain yet. Please use Portal Sign In.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showNotice('Sign-in popup was closed before completing.');
      } else {
        showNotice(
          err instanceof Error ? err.message : 'Unable to complete social sign-in. Try Google or Portal Sign In.'
        );
      }
    } finally {
      setSocialAuthLoading(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost) return;
    if (!currentUser) {
      onRequireSignIn?.();
      return;
    }
    const cleanText = commentText.trim();
    if (!cleanText) return;
    setSubmittingComment(true);
    try {
      const typingDurationSeconds = typingStartRef.current
        ? Math.max(0.2, (Date.now() - typingStartRef.current) / 1000)
        : 5;
      const idToken = await currentUser.getIdToken();
      const identity = resolveUserIdentityMeta(currentUser, currentUserName);

      await addNewsComment({
        postId: selectedPost.id,
        authorUid: currentUser.uid,
        authorName: identity.verifiedRealName,
        verifiedRealName: identity.verifiedRealName,
        identityProvider: identity.identityProvider,
        socialProfilePictureUrl: identity.socialProfilePictureUrl,
        socialEmailOrId: identity.socialEmailOrId,
        typingDurationSeconds,
        idToken,
        body: cleanText,
      });
      setCommentText('');
      typingStartRef.current = null;
      await loadSocialData();
      showNotice('Comment published and locked to your verified profile.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleToggleHideComment = async (comment: NewsCommentRecord) => {
    if (!canModerateComments) return;
    setTogglingHideId(comment.id);
    try {
      await toggleHideNewsCommentAdmin(comment.id, !comment.isHiddenByAdmin);
      await loadSocialData();
      showNotice(comment.isHiddenByAdmin ? 'Comment restored to public view.' : 'Comment hidden from public view.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to update comment visibility.');
    } finally {
      setTogglingHideId(null);
    }
  };

  const handleConfirmDeleteComment = async (commentId: string) => {
    if (!canModerateComments) return;
    try {
      await deleteNewsComment(commentId);
      setConfirmDeleteCommentId(null);
      await loadSocialData();
      showNotice('Comment permanently deleted by Admin.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to delete comment.');
    }
  };

  const handleCopyShareLink = async (item: UnifiedNewsItem) => {
    const links = buildSocialShareLinks(item);
    try {
      await navigator.clipboard.writeText(links.summary);
      setCopiedPostId(item.id);
      setTimeout(() => setCopiedPostId(null), 2000);
    } catch {
      showNotice('Copy failed — use one of the social links below.');
    }
  };

  const selectedComments = selectedPost ? commentsByPost.get(selectedPost.id) || [] : [];
  const selectedLikes = selectedPost ? likesByPost.get(selectedPost.id) || [] : [];
  const selectedLikedByMe = Boolean(
    currentUser && selectedLikes.some((l) => l.userId === currentUser.uid)
  );
  const currentIdentity = currentUser ? resolveUserIdentityMeta(currentUser, currentUserName) : null;

  return (
    <section id="news" className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-2">
            01. Campus News, Stories &amp; Updates
          </p>
          <h2 className="font-display text-3xl font-bold text-[#521031] tracking-tight">
            Latest from ISSACHOR BIBLE COLLEGE
          </h2>
          <p className="text-sm text-[#5f4b54] mt-1">
            Articles, campus photo stories, and short videos — like, comment, and share to all social media.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-[#e6d5de] rounded-lg p-1 gap-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'text', label: 'Articles' },
                { id: 'photo', label: 'Photos' },
                { id: 'video', label: 'Videos' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  filter === opt.id
                    ? 'bg-[#7a1c4b] text-white'
                    : 'text-[#5f4b54] hover:text-[#521031]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {onOpenCPanel && (
            <button
              type="button"
              onClick={onOpenCPanel}
              className="text-xs font-bold text-[#7a1c4b] hover:text-[#521031] hover:underline px-2 py-1.5 cursor-pointer"
            >
              Manage Posts →
            </button>
          )}
        </div>
      </div>

      {socialNotice && (
        <div className="mb-5 rounded-lg bg-[#fffbeb] border border-[#fde68a] px-4 py-2.5 text-xs font-semibold text-[#78350f]">
          {socialNotice}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e6d5de] rounded-xl p-10 text-center">
          <p className="text-sm text-[#5f4b54]">
            No posts in this media category yet. Switch to “All” or check back soon.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const videoEmbed = item.mediaType === 'video' ? toVideoEmbed(item.mediaUrl) : null;
            const postLikes = likesByPost.get(item.id) || [];
            const postComments = commentsByPost.get(item.id) || [];
            const likedByMe = Boolean(
              currentUser && postLikes.some((l) => l.userId === currentUser.uid)
            );
            const shareOpen = openSharePostId === item.id;
            const links = buildSocialShareLinks(item);

            return (
              <article
                key={item.id}
                className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#7a1c4b]/50 transition-colors"
              >
                <div>
                  {item.mediaType === 'photo' && item.mediaUrl ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPost(item)}
                      className="block w-full aspect-[16/10] bg-[#f6eef2] overflow-hidden cursor-pointer group"
                    >
                      <img
                        src={item.mediaUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                  ) : item.mediaType === 'video' ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPost(item)}
                      className="relative w-full aspect-[16/10] bg-[#24161c] flex flex-col items-center justify-center text-white cursor-pointer group overflow-hidden"
                    >
                      <span className="w-12 h-12 rounded-full bg-[#f4b41a] text-[#2a1f24] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                      <span className="mt-3 font-mono text-xs text-white/90">
                        Short Video · {formatVideoDuration(item.videoDurationSeconds)}
                      </span>
                      {!videoEmbed && (
                        <span className="text-[11px] text-white/65 mt-1">Click to read &amp; open link</span>
                      )}
                    </button>
                  ) : (
                    <div className="px-6 pt-6 pb-2 flex items-center gap-2 text-[#7a1c4b]">
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="font-mono text-xs font-semibold uppercase tracking-wide">
                        Article
                      </span>
                    </div>
                  )}

                  <div className="p-6 pt-4">
                    <p className="text-xs font-medium text-[#5f4b54] mb-2">
                      {categoryLabel(item.category)} · {item.dateLabel}
                      {item.mediaType === 'video'
                        ? ` · ${formatVideoDuration(item.videoDurationSeconds)} video`
                        : item.mediaType === 'photo'
                        ? ' · Photo story'
                        : ''}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#521031] leading-snug mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#5f4b54] leading-relaxed line-clamp-4 whitespace-pre-line">
                      {item.body}
                    </p>
                  </div>
                </div>

                {/* Card Social Engagement Footer: Like, Comment, Share to Social Media */}
                <div className="px-5 py-3.5 border-t border-[#f1e6ec] space-y-2.5 bg-[#fcf8fa]/60">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#5f4b54] truncate">By {item.authorName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedPost(item)}
                      className="font-bold text-[#7a1c4b] hover:text-[#521031] hover:underline shrink-0 cursor-pointer"
                    >
                      {item.mediaType === 'video' ? 'Watch & Comment →' : 'Read & Comment →'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#f1e6ec] text-xs">
                    <button
                      type="button"
                      disabled={likingId === item.id}
                      onClick={() => void handleLikeClick(item)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border font-semibold transition cursor-pointer tabular-nums ${
                        likedByMe
                          ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                          : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-current' : ''}`} />
                      <span>Like ({postLikes.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedPost(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#e6d5de] bg-white text-[#521031] font-semibold hover:border-[#7a1c4b] transition cursor-pointer tabular-nums"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Comment ({postComments.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenSharePostId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#e6d5de] bg-white text-[#2e7d32] font-semibold hover:border-[#2e7d32] transition cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>

                  {shareOpen && (
                    <div className="pt-2 border-t border-[#e6d5de] flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <a
                        href={links.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-[#25D366] text-white hover:brightness-95"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={links.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-[#1877F2] text-white hover:brightness-95"
                      >
                        Facebook
                      </a>
                      <a
                        href={links.twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-[#111827] text-white hover:brightness-95"
                      >
                        X / Twitter
                      </a>
                      <a
                        href={links.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-[#0088cc] text-white hover:brightness-95"
                      >
                        Telegram
                      </a>
                      <a
                        href={links.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-[#0A66C2] text-white hover:brightness-95"
                      >
                        LinkedIn
                      </a>
                      <a
                        href={links.email}
                        className="px-2 py-1 rounded bg-[#521031] text-white hover:bg-[#7a1c4b]"
                      >
                        Email
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyShareLink(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#d6c2cb] bg-white text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                      >
                        {copiedPostId === item.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#2e7d32]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lightbox / Video Reader / Full Social Comments & Share Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e6d5de]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#e6d5de] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#7a1c4b]">
                  {categoryLabel(selectedPost.category)} · {selectedPost.dateLabel} · By{' '}
                  {selectedPost.authorName}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#521031] mt-1">
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Close post"
                className="p-2 rounded-md text-[#5f4b54] hover:bg-[#f6eef2] hover:text-[#521031] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {selectedPost.mediaType === 'photo' && selectedPost.mediaUrl && (
                <div className="rounded-xl overflow-hidden bg-[#f6eef2] border border-[#e6d5de]">
                  <img
                    src={selectedPost.mediaUrl}
                    alt={selectedPost.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[420px] object-cover"
                  />
                </div>
              )}

              {selectedPost.mediaType === 'video' && (() => {
                const embed = toVideoEmbed(selectedPost.mediaUrl);
                if (!embed) {
                  return selectedPost.mediaUrl ? (
                    <div className="p-5 rounded-xl bg-[#fcf8fa] border border-[#e6d5de] text-sm text-[#5f4b54]">
                      Video link:{' '}
                      <a
                        href={selectedPost.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#7a1c4b] font-semibold underline break-all"
                      >
                        {selectedPost.mediaUrl}
                      </a>
                    </div>
                  ) : null;
                }
                if (embed.kind === 'video') {
                  return (
                    <video
                      src={embed.src}
                      controls
                      className="w-full aspect-video rounded-xl bg-black"
                    />
                  );
                }
                return (
                  <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                    <iframe
                      src={embed.src}
                      title={selectedPost.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                );
              })()}

              <p className="text-sm sm:text-base text-[#2a1f24] leading-relaxed whitespace-pre-line">
                {selectedPost.body}
              </p>

              {selectedPost.mediaType === 'video' && (
                <p className="text-xs font-mono text-[#5f4b54]">
                  Duration: {formatVideoDuration(selectedPost.videoDurationSeconds)} (Max 4:00)
                </p>
              )}

              {/* Like + Share to All Social Media Strip */}
              <div className="pt-4 border-t border-[#e6d5de] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={likingId === selectedPost.id}
                    onClick={() => void handleLikeClick(selectedPost)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-bold transition cursor-pointer tabular-nums ${
                      selectedLikedByMe
                        ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                        : 'bg-[#fcf8fa] text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${selectedLikedByMe ? 'fill-current' : ''}`} />
                    <span>{selectedLikedByMe ? 'Liked' : 'Like Post'} ({selectedLikes.length})</span>
                  </button>

                  {(() => {
                    const modalLinks = buildSocialShareLinks(selectedPost);
                    return (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                        <span className="text-[#5f4b54] mr-1">Share:</span>
                        <a
                          href={modalLinks.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded bg-[#25D366] text-white hover:brightness-95"
                        >
                          WhatsApp
                        </a>
                        <a
                          href={modalLinks.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded bg-[#1877F2] text-white hover:brightness-95"
                        >
                          Facebook
                        </a>
                        <a
                          href={modalLinks.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded bg-[#111827] text-white hover:brightness-95"
                        >
                          X
                        </a>
                        <a
                          href={modalLinks.telegram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded bg-[#0088cc] text-white hover:brightness-95"
                        >
                          Telegram
                        </a>
                        <a
                          href={modalLinks.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded bg-[#0A66C2] text-white hover:brightness-95"
                        >
                          LinkedIn
                        </a>
                        <a
                          href={modalLinks.email}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#521031] text-white hover:bg-[#7a1c4b]"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Email
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyShareLink(selectedPost)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedPostId === selectedPost.id ? 'Copied!' : 'Copy'}
                        </button>
                        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                          <button
                            type="button"
                            onClick={() =>
                              void navigator.share({
                                title: selectedPost.title,
                                text: modalLinks.summary,
                                url: modalLinks.shareUrl,
                              }).catch(() => undefined)
                            }
                            className="px-2.5 py-1.5 rounded border border-[#e6d5de] text-[#2e7d32] hover:border-[#2e7d32] cursor-pointer"
                          >
                            More
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Verified Immutable Community Comments Section */}
              <div className="pt-4 border-t border-[#e6d5de] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-sans font-bold text-sm text-[#521031] flex items-center gap-2 tabular-nums">
                    <MessageCircle className="w-4 h-4 text-[#7a1c4b]" />
                    Verified Community Discussion ({selectedComments.length})
                  </h4>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f6eef2] border border-[#e6d5de] text-[11px] font-semibold text-[#521031]">
                    <Lock className="w-3 h-3 text-[#7a1c4b]" />
                    Locked after posting
                  </span>
                </div>

                {socialNotice && (
                  <div className="rounded-lg bg-[#fffbeb] border border-[#fde68a] px-3.5 py-2 text-xs font-semibold text-[#78350f]">
                    {socialNotice}
                  </div>
                )}

                {currentUser && currentIdentity ? (
                  <form onSubmit={handleAddComment} className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {currentIdentity.socialProfilePictureUrl ? (
                          <img
                            src={currentIdentity.socialProfilePictureUrl}
                            alt={currentIdentity.verifiedRealName}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded object-cover border border-[#e6d5de] shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded bg-[#521031] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {currentIdentity.verifiedRealName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span className="font-bold text-[#2a1f24] truncate">
                          {currentIdentity.verifiedRealName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#e8f5e9] border border-[#c8e6c9] text-[#1f5a23] text-[11px] font-semibold inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          {currentIdentity.identityProvider}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5f4b54]">
                        Geo &amp; anti-bot verification active
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={commentText}
                      onFocus={() => {
                        if (!typingStartRef.current) typingStartRef.current = Date.now();
                      }}
                      onChange={(e) => {
                        if (!typingStartRef.current) typingStartRef.current = Date.now();
                        setCommentText(e.target.value);
                      }}
                      placeholder="Write a verified comment (cannot be edited or deleted once posted)..."
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5f4b54] flex items-center gap-1">
                        <Lock className="w-3 h-3 text-[#7a1c4b]" />
                        Note: Comments are immutable once posted; only Admins can hide or remove content.
                      </span>
                      <button
                        type="submit"
                        disabled={submittingComment || !commentText.trim()}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {submittingComment ? 'Verifying & Locking...' : 'Post Verified Comment'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-3">
                    <div>
                      <p className="text-xs font-bold text-[#521031]">
                        Verify Your Real Identity to Comment
                      </p>
                      <p className="text-xs text-[#5f4b54] mt-0.5">
                        Sign in with Google, Facebook, or your IBC Student/Staff Portal account. Anonymous commenting is disabled, and comments are locked after submission.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={socialAuthLoading !== null}
                        onClick={() => void handleSocialCommentAuth('google')}
                        className="px-3.5 py-2 rounded-md bg-white border border-[#e6d5de] text-[#2a1f24] text-xs font-bold hover:border-[#7a1c4b] disabled:opacity-50 cursor-pointer"
                      >
                        {socialAuthLoading === 'google' ? 'Connecting Google...' : 'Continue with Google'}
                      </button>
                      <button
                        type="button"
                        disabled={socialAuthLoading !== null}
                        onClick={() => void handleSocialCommentAuth('facebook')}
                        className="px-3.5 py-2 rounded-md bg-[#1877F2] text-white text-xs font-bold hover:brightness-95 disabled:opacity-50 cursor-pointer"
                      >
                        {socialAuthLoading === 'facebook' ? 'Connecting Facebook...' : 'Continue with Facebook'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPost(null);
                          onRequireSignIn?.();
                        }}
                        className="px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                      >
                        Portal Sign In
                      </button>
                    </div>
                  </div>
                )}

                {selectedComments.length === 0 ? (
                  <p className="text-xs text-[#5f4b54]">
                    No comments yet. Verify your profile above to share the first response.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {selectedComments.map((c) => {
                      const displayName = c.verifiedRealName || c.authorName || 'IBC Member';
                      const provider = c.identityProvider || 'Verified Student/Staff';
                      const countryName = c.countryName || 'Campus Network';
                      const countryCode = c.countryCode || 'IBC';
                      const cityName = c.cityName || 'Addis Ababa';
                      const aiScore = typeof c.aiConfidenceScore === 'number' ? c.aiConfidenceScore : 0;
                      const adminMeta = adminMetaMap[c.id];
                      const confirmingDelete = confirmDeleteCommentId === c.id;

                      return (
                        <div
                          key={c.id}
                          className={`rounded-xl border px-4 py-3 space-y-2 transition-opacity ${
                            c.isHiddenByAdmin
                              ? 'bg-[#fef2f2]/60 border-[#fecaca] opacity-65'
                              : 'bg-[#fcf8fa] border-[#e6d5de]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              {c.socialProfilePictureUrl ? (
                                <img
                                  src={c.socialProfilePictureUrl}
                                  alt={displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded object-cover border border-[#e6d5de] shrink-0 mt-0.5"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded bg-[#521031] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {displayName.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-bold text-[#521031]">
                                    {displayName}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-white border border-[#e6d5de] text-[10px] font-semibold text-[#521031]">
                                    {provider}
                                  </span>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#e6d5de] text-[10px] font-medium text-[#5f4b54]">
                                    <Globe className="w-2.5 h-2.5 text-[#7a1c4b]" />
                                    {cityName ? `${cityName}, ` : ''}{countryName} ({countryCode})
                                  </span>
                                  {c.isSuspectedAiOrBot ? (
                                    <span
                                      title={c.detectionReason || 'Suspected automated or AI-generated content'}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fef3c7] border border-[#f59e0b]/40 text-[10px] font-bold text-[#92400e] tabular-nums"
                                    >
                                      <Bot className="w-2.5 h-2.5" />
                                      AI / Bot Flagged ({aiScore}%)
                                    </span>
                                  ) : (
                                    <span
                                      title={c.detectionReason || 'Natural typing cadence verified'}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#e8f5e9] border border-[#c8e6c9] text-[10px] font-semibold text-[#1f5a23]"
                                    >
                                      <UserCheck className="w-2.5 h-2.5" />
                                      Human Verified
                                    </span>
                                  )}
                                  {c.isHiddenByAdmin && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#fee2e2] border border-[#fecaca] text-[10px] font-bold text-[#b91c1c]">
                                      Hidden by Admin
                                    </span>
                                  )}
                                </div>

                                <p className="text-[11px] text-[#5f4b54] tabular-nums flex flex-wrap items-center gap-1.5">
                                  <span>{formatCommentDate(c)}</span>
                                  <span>· Locked</span>
                                  {isAdmin && adminMeta?.ipAddress && (
                                    <span className="font-mono text-[10px] text-[#7a1c4b]">
                                      | IP: {adminMeta.ipAddress}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            {/* Strictly Admin / SuperAdmin Moderation Controls */}
                            {canModerateComments && (
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={togglingHideId === c.id}
                                  onClick={() => void handleToggleHideComment(c)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#e6d5de] bg-white text-[11px] font-semibold text-[#521031] hover:border-[#7a1c4b] disabled:opacity-50 cursor-pointer"
                                >
                                  {c.isHiddenByAdmin ? (
                                    <>
                                      <Eye className="w-3 h-3" />
                                      Unhide
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="w-3 h-3" />
                                      Hide
                                    </>
                                  )}
                                </button>

                                {confirmingDelete ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => void handleConfirmDeleteComment(c.id)}
                                      className="px-2 py-1 rounded bg-[#b91c1c] text-white text-[11px] font-bold hover:bg-[#991b1b] cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCommentId(null)}
                                      className="px-2 py-1 rounded border border-[#e6d5de] bg-white text-[11px] font-semibold text-[#5f4b54] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCommentId(c.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#fecaca] bg-white text-[11px] font-semibold text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Delete
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <p className="text-sm text-[#2a1f24] whitespace-pre-wrap break-words pl-0 sm:pl-10">
                            {c.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface NewsManagerPanelProps {
  authorUid: string;
  authorName: string;
  posts: NewsPostRecord[];
  onNewsChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function NewsManagerPanel({
  authorUid,
  authorName,
  posts,
  onNewsChanged,
  showToast,
}: NewsManagerPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<NewsMediaType>('text');
  const [category, setCategory] = useState<NewsCategory>('news');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [durationMin, setDurationMin] = useState('2');
  const [durationSec, setDurationSec] = useState('0');
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setMediaType('text');
    setCategory('news');
    setTitle('');
    setBody('');
    setMediaUrl('');
    setDurationMin('2');
    setDurationSec('0');
    setError('');
  };

  const handleEditStart = (post: NewsPostRecord) => {
    setEditingId(post.id);
    setMediaType(post.mediaType);
    setCategory(post.category);
    setTitle(post.title);
    setBody(post.body);
    setMediaUrl(post.mediaUrl || '');
    const total = Math.max(0, Math.min(MAX_VIDEO_SECONDS, Number(post.videoDurationSeconds) || 0));
    setDurationMin(String(Math.floor(total / 60)));
    setDurationSec(String(total % 60));
    setError('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setMediaUrl(compressed);
      showToast('Photo compressed and ready to publish.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 2) {
      setError('Enter a headline of at least 2 characters.');
      return;
    }
    if (!body.trim()) {
      setError('Write the news paragraph or caption before publishing.');
      return;
    }

    let videoDurationSeconds = 0;
    if (mediaType === 'photo' && !mediaUrl.trim()) {
      setError('Upload a photo or paste an https:// image URL.');
      return;
    }
    if (mediaType === 'video') {
      if (!mediaUrl.trim()) {
        setError('Paste a YouTube, Vimeo, or direct MP4/WebM video URL.');
        return;
      }
      const mins = Math.max(0, parseInt(durationMin || '0', 10) || 0);
      const secs = Math.max(0, parseInt(durationSec || '0', 10) || 0);
      videoDurationSeconds = mins * 60 + secs;
      if (videoDurationSeconds > MAX_VIDEO_SECONDS) {
        setError('Short videos on the Home Page must be 4 minutes (4:00 / 240 seconds) or shorter.');
        return;
      }
      if (videoDurationSeconds <= 0) {
        videoDurationSeconds = 120;
      }
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateNewsPost(editingId, authorName, {
          title,
          body,
          mediaType,
          mediaUrl: mediaType === 'text' ? '' : mediaUrl,
          videoDurationSeconds,
          category,
        });
        showToast('News post updated on Home Page.');
      } else {
        await createNewsPost(authorUid, authorName, {
          title,
          body,
          mediaType,
          mediaUrl: mediaType === 'text' ? '' : mediaUrl,
          videoDurationSeconds,
          category,
        });
        showToast('News post published to Home Page.');
      }
      resetForm();
      await onNewsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save news post.');
    } finally {
      setSaving(false);
    }
  };

  const previewEmbed = mediaType === 'video' ? toVideoEmbed(mediaUrl) : null;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#521031]">
              {editingId ? 'Edit News Post' : 'Publish News Post to Home Page'}
            </h2>
            <p className="text-xs text-[#5f4b54] mt-0.5">
              Share a paragraph article, photo with story, or short video (up to 4 minutes).
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#5f4b54] hover:text-[#521031] underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* Media Type Selector */}
        <div className="grid sm:grid-cols-3 gap-2.5">
          {(
            [
              { id: 'text', label: 'Paragraph Article', icon: FileText },
              { id: 'photo', label: 'Photo with Story', icon: ImageIcon },
              { id: 'video', label: 'Short Video (max 4 min)', icon: Video },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = mediaType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMediaType(opt.id);
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#7a1c4b] border-[#7a1c4b] text-white'
                    : 'bg-[#fcf8fa] border-[#e6d5de] text-[#2a1f24] hover:border-[#7a1c4b]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Headline *</label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Spring Semester Chapel & Graduation Highlights"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
            >
              <option value="news">College News</option>
              <option value="campus">Campus Life</option>
              <option value="event">Event</option>
              <option value="sermon">Teaching / Devotion</option>
              <option value="announcement">Announcement</option>
            </select>
          </div>
        </div>

        {mediaType === 'photo' && (
          <div className="grid sm:grid-cols-2 gap-4 items-start bg-[#fcf8fa] border border-[#e6d5de] rounded-lg p-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Upload Photo (auto-compressed)
                </label>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#7a1c4b] bg-white text-xs font-bold text-[#7a1c4b] hover:bg-[#f6eef2] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{compressing ? 'Compressing...' : 'Choose Image File'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Or paste Image URL (https://...)
                </label>
                <input
                  type="url"
                  value={mediaUrl.startsWith('data:') ? '' : mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://example.com/campus-photo.jpg"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                />
              </div>
            </div>
            <div>
              {mediaUrl ? (
                <div className="relative rounded-lg overflow-hidden border border-[#e6d5de] bg-white">
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaUrl('')}
                    className="absolute top-2 right-2 p-1 rounded-full bg-black/65 text-white cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-36 rounded-lg border border-dashed border-[#c9aebc] flex items-center justify-center text-xs text-[#5f4b54]">
                  Photo preview
                </div>
              )}
            </div>
          </div>
        )}

        {mediaType === 'video' && (
          <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-lg p-4 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Video URL (YouTube, Vimeo, or direct MP4/WebM) *
                </label>
                <input
                  type="url"
                  required
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://.../clip.mp4"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Min (0–4)</label>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Sec (0–59)</label>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>

            {previewEmbed && (
              <div className="rounded-lg overflow-hidden bg-black aspect-video max-w-md">
                {previewEmbed.kind === 'video' ? (
                  <video src={previewEmbed.src} controls className="w-full h-full" />
                ) : (
                  <iframe
                    src={previewEmbed.src}
                    title="Video preview"
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-[#2a1f24] mb-1">
            {mediaType === 'text' ? 'Paragraph Content *' : 'Words / Caption *'}
          </label>
          <textarea
            required
            rows={4}
            maxLength={4000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              mediaType === 'text'
                ? 'Write the full news article or institutional message...'
                : 'Describe the photo or summarize this short video...'
            }
            className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={saving || compressing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {saving
              ? 'Publishing...'
              : editingId
              ? 'Save Changes'
              : 'Publish to Home Page'}
          </button>
        </div>
      </form>

      {/* Published Posts List */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
          <h3 className="font-sans font-bold text-sm text-[#521031]">
            Published News Posts ({posts.length})
          </h3>
          <span className="text-xs text-[#5f4b54]">Live on Home Page</span>
        </div>

        {posts.length === 0 ? (
          <p className="p-8 text-xs text-[#5f4b54]">
            No live posts published yet. Until you publish your first post, the Home Page displays starter IBC updates.
          </p>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {posts.map((post) => (
              <div key={post.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {post.mediaType === 'photo' && post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-20 h-14 rounded-md object-cover border border-[#e6d5de] shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-14 rounded-md bg-[#f6eef2] border border-[#e6d5de] flex items-center justify-center text-[#7a1c4b] shrink-0">
                      {post.mediaType === 'video' ? (
                        <Video className="w-5 h-5" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-[#5f4b54]">
                      {categoryLabel(post.category)} · {post.mediaType.toUpperCase()}
                      {post.mediaType === 'video'
                        ? ` (${formatVideoDuration(post.videoDurationSeconds)})`
                        : ''}{' '}
                      · {formatPostDate(post)} · {post.authorName}
                    </p>
                    <h4 className="font-bold text-sm text-[#2a1f24] mt-0.5 truncate">
                      {post.title}
                    </h4>
                    <p className="text-xs text-[#5f4b54] line-clamp-2 mt-1">{post.body}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditStart(post)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteNewsPost(post.id);
                      await onNewsChanged();
                      showToast('News post deleted.');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#fecaca] text-xs font-semibold text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
