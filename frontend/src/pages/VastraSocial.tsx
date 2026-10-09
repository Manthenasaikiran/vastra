import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { getSocialFeed, toggleSocialLike, createSocialPost, getSocialComments, addSocialComment, toggleSocialFollow } from '../api';
import api from '../services/api';
import '../styles/vastra-social.css';

const demo = [
  { id: -1, user: { id: 101, name: 'Vastra Studio' }, title: 'Modern Indian Evening', caption: 'Festive, sharp and easy to wear.', occasion: 'Wedding', imageUrl: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1200&q=85', liked: false, _count: { likes: 428, comments: 31 } },
  { id: -2, user: { id: 102, name: 'Style by Aarav' }, title: 'Quiet Luxury Weekend', caption: 'Neutral layers. One clean silhouette.', occasion: 'Weekend', imageUrl: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&q=85', liked: false, _count: { likes: 812, comments: 54 } },
];

export default function VastraSocial() {
  const [shopLook, setShopLook] = useState<any>(null);

  async function openShopLook(postId: number) {
    try {
      const r = await api.get(`/social/posts/${postId}/shop`);
      setShopLook(r.data);
    } catch (e) {
      console.error(e);
    }
  }

  const [posts, setPosts] = useState<any[]>(demo);
  const [loading, setLoading] = useState(true);
  const [commentPost, setCommentPost] = useState<number | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [comment, setComment] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const load = async () => { try { const r = await getSocialFeed(); if (r.data?.items?.length) setPosts(r.data.items); } catch {} finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const like = async (id: number) => { if (id < 0) { setPosts(p => p.map(x => x.id === id ? { ...x, liked: !x.liked, _count: { ...x._count, likes: x._count.likes + (x.liked ? -1 : 1) } } : x)); return; } try { const r = await toggleSocialLike(id); setPosts(p => p.map(x => x.id === id ? { ...x, liked: r.data.liked, _count: { ...x._count, likes: x._count.likes + (r.data.liked ? 1 : -1) } } : x)); } catch {} };
  const openComments = async (id: number) => { setCommentPost(id); if (id < 0) { setComments([]); return; } try { const r = await getSocialComments(id); setComments(r.data || []); } catch {} };
  const submitComment = async () => { if (!comment.trim() || !commentPost || commentPost < 0) return; try { const r = await addSocialComment(commentPost, comment.trim()); setComments(c => [r.data, ...c]); setComment(''); } catch {} };
  const publish = async () => { if (!title.trim()) return; try { const r = await createSocialPost({ title, caption, imageUrl, occasion: 'My Look' }); setPosts(p => [r.data, ...p]); setTitle(''); setCaption(''); setImageUrl(''); setShowCreate(false); } catch {} };

  return <Layout>
    <main className="social-shell">
      <header className="social-hero"><div><span className="eyebrow">VASTRA DISCOVER</span><h1>Wear it. Share it. <em>Own the look.</em></h1><p>A personalized fashion community where every outfit can become inspiration and every look can be shoppable.</p></div><button className="create-btn" onClick={() => setShowCreate(true)}>＋ Post a Look</button></header>
      <div className="social-tabs"><button className="active">For You</button><button>Following</button><button>Trending</button><button>Wedding</button><button>Streetwear</button><button>Office</button></div>
      {showCreate && <section className="create-card"><h2>Share your look</h2><input placeholder="Look title" value={title} onChange={e => setTitle(e.target.value)} /><textarea placeholder="Tell people about the look" value={caption} onChange={e => setCaption(e.target.value)} /><input placeholder="Image URL (or connect upload next)" value={imageUrl} onChange={e => setImageUrl(e.target.value)} /><div><button onClick={publish}>Publish</button><button className="ghost" onClick={() => setShowCreate(false)}>Cancel</button></div></section>}
      <section className="social-grid">{posts.map((p) => <article className="post-card" key={p.id}><img src={p.imageUrl || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=85'} alt={p.title} /><div className="post-body"><div className="creator"><div className="avatar">{(p.user?.name || 'V').slice(0,1)}</div><div><strong>{p.user?.name || 'Vastra Creator'}</strong><small>{p.occasion || 'Fashion'}</small></div><button onClick={() => p.user?.id > 0 && toggleSocialFollow(p.user.id)}>Follow</button></div><h2>{p.title}</h2><p>{p.caption}</p><div className="actions"><button onClick={() => like(p.id)} className={p.liked ? 'liked' : ''}>♥ {p._count?.likes || 0}</button><button onClick={() => openComments(p.id)}>💬 {p._count?.comments || 0}</button><button>↗ Share</button><button className="shop" onClick={() => p.id > 0 && openShopLook(p.id)}>Shop this look</button></div></div></article>)}</section>
      {loading && <div className="loading">Personalizing your fashion feed…</div>}
      {commentPost !== null && <div className="comment-drawer"><div className="drawer-head"><h3>Comments</h3><button onClick={() => setCommentPost(null)}>×</button></div>{comments.map(c => <div className="comment" key={c.id}><b>{c.user?.name}</b><span>{c.body}</span></div>)}<div className="comment-input"><input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment…" onKeyDown={e => e.key === 'Enter' && submitComment()} /><button onClick={submitComment}>Send</button></div></div>}
    </main>
  </Layout>;
}
