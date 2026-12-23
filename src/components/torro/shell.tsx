import { Link, useRouterState } from '@tanstack/react-router';
import { MessageSquare, History, UserRound, Plus, ArrowUpRight, ShieldCheck, Crown, PanelLeftClose } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { BRAND } from '@/lib/torro';
import { useSession } from './session';
export function Mark({large=false}:{large?:boolean}){return <span className={large?'torro-mark large':'torro-mark'} aria-hidden="true"><Crown/><span>T</span></span>;}
export function Shell({children}:{children:ReactNode}){
 const pathname=useRouterState({select:s=>s.location.pathname});const {user,account,ready,error,refresh}=useSession();const [collapsed,setCollapsed]=useState(false);
 return <div className={`app-shell ${collapsed?'compact':''}`}>
 <aside className="sidebar"><Link to="/" className="brand-lockup"><Mark/><span><strong>{BRAND}</strong><small>НЕЗАВИСИМЫЙ ИНТЕЛЛЕКТ</small></span></Link>
 <Link to="/" search={{fresh:String(Date.now())}} className="new-chat"><Plus size={18}/> Новый диалог <span>↗</span></Link>
 <div className="nav-label">ПРОСТРАНСТВО TORRO</div><nav aria-label="Основная навигация">
 <Link to="/" className={pathname==='/'?'nav-item active':'nav-item'}><MessageSquare size={18}/> Диалог <span className="tiny-tag">AI</span></Link>
 <Link to="/history" className={pathname==='/history'?'nav-item active':'nav-item'}><History size={18}/> История диалогов</Link>
 <Link to="/profile" className={pathname==='/profile'?'nav-item active':'nav-item'}><UserRound size={18}/> Профиль и память</Link>
 {account?.isAdmin&&<Link to="/admin" className="nav-item"><ShieldCheck size={18}/> Администрирование</Link>}
 </nav><div className="sidebar-note"><span className="mini-star">✧</span><p>Хороший разговор<br/>начинается с любопытства.</p><span className="note-line"/></div>
 <div className="sidebar-bottom"><div className="community"><span className="community-symbol">♠</span><div><b>Сообщество Torro</b><small>Одно пространство. Много идей.</small></div><ArrowUpRight size={15}/></div>
 <Link to="/profile" className="user-row"><span className="user-avatar"><UserRound size={18}/></span><div><b>{account?.profile.display_name??'Гость'}</b><small>{user?'Личный аккаунт':'Демо · без сохранения'}</small></div><span className="profile-dot">•••</span></Link></div></aside>
 <div className="workspace"><header className="topbar"><div className="topbar-left"><button className="desktop-toggle icon-button" aria-label="Свернуть боковую панель" onClick={()=>setCollapsed(!collapsed)}><PanelLeftClose size={18}/></button><span className="mobile-brand"><Mark/></span><span>Torro <span className="topbar-ai">AI</span><span className="topbar-divider">/</span><span className="topbar-sub">{pathname==='/history'?'История':pathname==='/profile'?'Личное пространство':pathname==='/admin'?'Управление':'Ваш собеседник'}</span></span></div><span className="private-label"><ShieldCheck size={14}/> Личное пространство</span></header>
 {!ready&&<div className="loading-line" aria-live="polite">Проверяем сессию…</div>}{error&&<div role="alert" className="notice">{error} <button onClick={refresh}>Повторить</button></div>}{children}
 <nav className="mobile-nav" aria-label="Мобильная навигация"><Link to="/" className={pathname==='/'?'active':''}><MessageSquare size={20}/>Диалог</Link><Link to="/history" className={pathname==='/history'?'active':''}><History size={20}/>История</Link><Link to="/profile" className={pathname==='/profile'?'active':''}><UserRound size={20}/>Профиль</Link></nav></div></div>;
}