import {useCallback,useEffect,useRef,useState} from "react";
import {NavLink,Outlet,useLocation,useNavigate} from "react-router-dom";
import {LogOut,ShieldCheck,ExternalLink,LayoutDashboard,CalendarDays,Users,UserCog,MessageCircle,UserCircle} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import {useAuth} from "../auth/AuthContext";
import {astrologerApi} from "../api/services";

type IncomingQuestion={id:number;question:string;customerName:string;status:"pending"|"claimed"|"answered"};

export default function PortalLayout({role}:{role:"admin"|"astrologer"}){
 const {user,logout}=useAuth();
 const navigate=useNavigate();
 const location=useLocation();
 const admin=role==="admin";
 const [unreadIds,setUnreadIds]=useState<number[]>([]);
 const [incomingAlert,setIncomingAlert]=useState<IncomingQuestion|null>(null);
 const knownIds=useRef<Set<number>|null>(null);
 const refreshIncoming=useCallback(async()=>{
  if(admin)return;
  try{
   const questions:IncomingQuestion[]=await astrologerApi.incomingQuestions();
   const pending=questions.filter(q=>q.status==="pending");
   const pendingIds=pending.map(q=>q.id);
   if(knownIds.current===null){
    knownIds.current=new Set(questions.map(q=>q.id));
    setUnreadIds(location.pathname==="/astrologer/questions"?[]:pendingIds);
   }else{
    const fresh=pending.find(q=>!knownIds.current!.has(q.id));
    if(fresh)setIncomingAlert(fresh);
    if(location.pathname!=="/astrologer/questions")setUnreadIds(previous=>Array.from(new Set([...previous,...pendingIds])));
    questions.forEach(q=>knownIds.current!.add(q.id));
   }
  }catch{/* Keep the workspace usable if the notification check temporarily fails. */}
 },[admin,location.pathname]);
 useEffect(()=>{
  if(admin)return;
  void refreshIncoming();
  const timer=window.setInterval(()=>void refreshIncoming(),4000);
  return()=>window.clearInterval(timer);
 },[admin,refreshIncoming]);
 useEffect(()=>{
  if(!admin&&location.pathname==="/astrologer/questions"){
   setUnreadIds([]);
   setIncomingAlert(null);
  }
 },[admin,location.pathname]);
 const links=admin?[
  {to:"/admin",label:"Overview",icon:LayoutDashboard,end:true},
  {to:"/admin/appointments",label:"Appointments",icon:CalendarDays},
  {to:"/admin/users",label:"Users",icon:Users},
  {to:"/admin/astrologers",label:"Astrologer management",icon:UserCog},
  {to:"/admin/profile",label:"My profile",icon:UserCircle}
 ]:[
  {to:"/astrologer",label:"Overview & analytics",icon:LayoutDashboard,end:true},
  {to:"/astrologer/appointments",label:"Appointments",icon:CalendarDays},
  {to:"/astrologer/clients",label:"My clients",icon:Users},
  {to:"/astrologer/questions",label:"Incoming questions",icon:MessageCircle},
  {to:"/astrologer/profile",label:"My profile & availability",icon:UserCircle}
 ];
 return <div className="portal">
  <aside className="sidebar"><div className="brand"><BrandLogo size={40}/><span><b>Jyotish Sansar</b><small>{admin?"ADMIN CONSOLE":"ASTROLOGER PORTAL"}</small></span></div><div className="side-label">WORKSPACE</div>
   <nav>{links.map(l=><NavLink key={l.to} to={l.to} end={"end" in l?l.end:false} className={({isActive})=>`${isActive?"active ":""}${!admin&&l.to==="/astrologer/questions"&&unreadIds.length?"has-unread":""}`}><l.icon size={18}/><span>{l.label}</span>{!admin&&l.to==="/astrologer/questions"&&unreadIds.length>0&&<span className="question-unread-badge">{unreadIds.length}</span>}</NavLink>)}</nav>
   <div className="sidebar-bottom"><a className="sidebar-public-link" href="http://localhost:5173" target="_blank" rel="noreferrer"><ExternalLink size={16}/> Visit Public Site</a><div className="security-note"><ShieldCheck size={18}/><span><b>Secure workspace</b><small>Role-protected access</small></span></div><button className="logout" onClick={()=>{logout();navigate("/login");}}><LogOut size={17}/> Sign out</button></div>
  </aside>
  <main className="main"><header className="topbar"><div><span className="eyebrow">{admin?"ADMINISTRATION":"YOUR PRACTICE"}</span><h1>{admin?"Admin dashboard":"Astrologer workspace"}</h1></div><div className="topbar-actions"><a className="visit-public-link" href="http://localhost:5173" target="_blank" rel="noreferrer"><ExternalLink size={15}/> Visit Public Site</a><div className="profile"><div className="avatar">{user?.profilePhoto?<img src={user.profilePhoto} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/>:user?.name?.charAt(0).toUpperCase()}</div><span><b>{user?.name}</b><small>{admin?"Administrator":"Approved astrologer"}</small></span></div></div></header><section className="content"><Outlet/></section></main>
  {!admin&&incomingAlert&&<div className="question-alert-backdrop" role="dialog" aria-modal="true" aria-labelledby="incoming-question-title"><section className="question-alert-card"><span className="eyebrow">NEW CUSTOMER QUESTION</span><h2 id="incoming-question-title">New question received</h2><p><strong>{incomingAlert.customerName}</strong> has sent a question. It is now available in Incoming questions.</p><blockquote>{incomingAlert.question}</blockquote><div className="question-alert-actions"><button className="secondary" onClick={()=>setIncomingAlert(null)}>Dismiss</button><button className="primary" onClick={()=>{setIncomingAlert(null);navigate("/astrologer/questions");}}>View question</button></div></section></div>}
 </div>;
}
